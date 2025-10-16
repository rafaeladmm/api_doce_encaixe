import { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

import { verificaToken } from '../middewares/verificaToken'

const prisma = new PrismaClient()
const router = Router()

// Schema de validação para o bolo (adicionado peso)
const boloSchema = z.object({
  nome: z.string().min(2, { message: "Nome do bolo deve possuir, no mínimo, 2 caracteres" }),
  sabor: z.string().min(2, { message: "Sabor deve possuir, no mínimo, 2 caracteres" }),
  preco: z.number(),
  descricao: z.string().optional().nullable(),
  foto: z.string(),
  destaque: z.boolean().optional(),
  peso: z.number({ required_error: "Peso é obrigatório" }), // novo campo
  categoriaId: z.number(),
  adminId: z.string().uuid()
})

// Listar todos os bolos ativos
router.get("/", async (req, res) => {
  try {
    const bolos = await prisma.bolo.findMany({
      where: { ativo: true },
      include: { categoria: true },
      orderBy: { id: 'desc' }
    })
    res.status(200).json(bolos)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

// Listar bolos em destaque
router.get("/destaques", async (req, res) => {
  try {
    const bolos = await prisma.bolo.findMany({
      where: { ativo: true, destaque: true },
      include: { categoria: true },
      orderBy: { id: 'desc' }
    })
    res.status(200).json(bolos)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

// Buscar bolo por ID
router.get("/:id", async (req, res) => {
  const { id } = req.params
  try {
    const bolo = await prisma.bolo.findFirst({
      where: { id: Number(id) },
      include: { categoria: true }
    })
    res.status(200).json(bolo)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

// Criar novo bolo
router.post("/", async (req, res) => {
  const valida = boloSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }

  const { nome, sabor, preco, descricao = null, foto, destaque = true, peso, categoriaId, adminId } = valida.data

  try {
    const bolo = await prisma.bolo.create({
      data: { nome, sabor, preco, descricao, foto, destaque, peso, categoriaId, adminId }
    })
    res.status(201).json(bolo)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

// Deletar bolo (soft delete)
router.delete("/:id", verificaToken, async (req, res) => {
  const { id } = req.params

  try {
    const bolo = await prisma.bolo.update({
      where: { id: Number(id) },
      data: { ativo: false }
    })

    const adminId = req.userLogadoId as string
    const adminNome = req.userLogadoNome as string
    const descricao = `Exclusão de bolo: ${bolo.nome}`
    const complemento = `Admin: ${adminNome}`

    await prisma.log.create({ data: { descricao, complemento, adminId } })

    res.status(200).json(bolo)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

// Atualizar bolo
router.put("/:id", async (req, res) => {
  const { id } = req.params
  const valida = boloSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }

  const { nome, sabor, preco, descricao, foto, destaque, peso, categoriaId, adminId } = valida.data

  try {
    const bolo = await prisma.bolo.update({
      where: { id: Number(id) },
      data: { nome, sabor, preco, descricao, foto, destaque, peso, categoriaId, adminId }
    })
    res.status(200).json(bolo)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

// Pesquisar bolos por termo ou preço
router.get("/pesquisa/:termo", async (req, res) => {
  const { termo } = req.params
  const termoNumero = Number(termo)

  if (isNaN(termoNumero)) {
    try {
      const bolos = await prisma.bolo.findMany({
        include: { categoria: true },
        where: {
          ativo: true,
          OR: [
            { nome: { contains: termo, mode: "insensitive" } },
            { sabor: { contains: termo, mode: "insensitive" } },
            { categoria: { nome: { equals: termo, mode: "insensitive" } } }
          ]
        }
      })
      res.status(200).json(bolos)
    } catch (error) {
      res.status(500).json({ erro: error })
    }
  } else {
    try {
      const bolos = await prisma.bolo.findMany({
        include: { categoria: true },
        where: { ativo: true, preco: { lte: termoNumero } }
      })
      res.status(200).json(bolos)
    } catch (error) {
      res.status(500).json({ erro: error })
    }
  }
})

// Alternar destaque
router.patch("/destacar/:id", verificaToken, async (req, res) => {
  const { id } = req.params
  try {
    const boloDestacar = await prisma.bolo.findUnique({ where: { id: Number(id) }, select: { destaque: true } })
    const bolo = await prisma.bolo.update({ where: { id: Number(id) }, data: { destaque: !boloDestacar?.destaque } })
    res.status(200).json(bolo)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

export default router
