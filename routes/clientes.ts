import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import bcrypt from 'bcrypt'
import { z } from 'zod'

const prisma = new PrismaClient()
const router = Router()

// Schema de validação do cliente (sem senha para PUT opcional)
const clienteSchema = z.object({
  nome: z.string().min(10, {
    message: "Nome do cliente deve possuir, no mínimo, 10 caracteres"
  }),
  email: z.string().email({ message: "Informe um e-mail válido" }),
  cidade: z.string(),
  senha: z.string().optional() // opcional para edição
})

// Função para validar complexidade da senha
function validaSenha(senha: string) {
  const erros: string[] = []

  if (senha.length < 8) erros.push("Senha deve possuir, no mínimo, 8 caracteres")

  let min = 0, mai = 0, num = 0, simb = 0
  for (const letra of senha) {
    if (/[a-z]/.test(letra)) min++
    else if (/[A-Z]/.test(letra)) mai++
    else if (/[0-9]/.test(letra)) num++
    else simb++
  }

  if (min === 0) erros.push("Senha deve possuir letra(s) minúscula(s)")
  if (mai === 0) erros.push("Senha deve possuir letra(s) maiúscula(s)")
  if (num === 0) erros.push("Senha deve possuir número(s)")
  if (simb === 0) erros.push("Senha deve possuir símbolo(s)")

  return erros
}

// Listar todos os clientes
router.get("/", async (req, res) => {
  try {
    const clientes = await prisma.cliente.findMany()
    res.status(200).json(clientes)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Cadastrar novo cliente
router.post("/", async (req, res) => {
  const valida = clienteSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json({ erro: valida.error })

  if (valida.data.senha) {
    const erros = validaSenha(valida.data.senha)
    if (erros.length > 0) return res.status(400).json({ erro: erros.join("; ") })
  }

  const salt = bcrypt.genSaltSync(12)
  const hash = valida.data.senha ? bcrypt.hashSync(valida.data.senha, salt) : undefined

  const { nome, email, cidade } = valida.data

  try {
    const cliente = await prisma.cliente.create({
      data: { nome, email, senha: hash!, cidade }
    })
    res.status(201).json(cliente)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Buscar cliente por ID
router.get("/:id", async (req, res) => {
  const { id } = req.params
  try {
    const cliente = await prisma.cliente.findUnique({ where: { id } })
    if (!cliente) return res.status(404).json({ erro: "Cliente não encontrado" })
    res.status(200).json(cliente)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Atualizar cliente (PUT)
router.put("/:id", async (req, res) => {
  const { id } = req.params
  const valida = clienteSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json({ erro: valida.error })

  try {
    const clienteExistente = await prisma.cliente.findUnique({ where: { id } })
    if (!clienteExistente) return res.status(404).json({ erro: "Cliente não encontrado" })

    let hash
    if (valida.data.senha) {
      const erros = validaSenha(valida.data.senha)
      if (erros.length > 0) return res.status(400).json({ erro: erros.join("; ") })
      const salt = bcrypt.genSaltSync(12)
      hash = bcrypt.hashSync(valida.data.senha, salt)
    }

    const clienteAtualizado = await prisma.cliente.update({
      where: { id },
      data: {
        nome: valida.data.nome,
        email: valida.data.email,
        cidade: valida.data.cidade,
        senha: hash ?? clienteExistente.senha
      }
    })

    res.status(200).json(clienteAtualizado)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Excluir cliente
router.delete("/:id", async (req, res) => {
  const { id } = req.params
  try {
    const clienteExistente = await prisma.cliente.findUnique({ where: { id } })
    if (!clienteExistente) return res.status(404).json({ erro: "Cliente não encontrado" })

    await prisma.cliente.delete({ where: { id } })
    res.status(200).json({ mensagem: "Cliente excluído com sucesso" })
  } catch (error) {
    res.status(400).json(error)
  }
})

export default router
