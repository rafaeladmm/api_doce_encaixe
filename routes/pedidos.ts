import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import { z } from 'zod'
import nodemailer from 'nodemailer'

const prisma = new PrismaClient()
const router = Router()

// Schema de validação do pedido
const pedidoSchema = z.object({
  clienteId: z.string(),
  boloId: z.number(),
  mensagem: z.string().min(10, { message: "Mensagem do pedido deve possuir, no mínimo, 10 caracteres" }),
})

async function enviaEmail(nome: string, email: string, mensagem: string, resposta: string) {
  const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 587,
    secure: false,
    auth: {
      user: process.env.MAILTRAP_EMAIL,
      pass: process.env.MAILTRAP_SENHA,
    },
  });

  const info = await transporter.sendMail({
    from: 'contato@docesebolos.com', // remetente do e-mail
    to: email,
    subject: "Re: Pedido de Bolo",
    text: resposta,
    html: `<h3>Estimado Cliente: ${nome}</h3>
           <h3>Pedido: ${mensagem}</h3>
           <h3>Resposta da Confeitaria: ${resposta}</h3>
           <p>Muito obrigado pelo seu contato!</p>
           <p>Confeitaria Doces & Bolos</p>`
  });

  console.log("Message sent: %s", info.messageId);
}

// Listar todos os pedidos
router.get("/", async (req, res) => {
  try {
    const pedidos = await prisma.pedido.findMany({
      include: {
        cliente: true,
        bolo: true
      },
      orderBy: { id: 'desc' }
    })
    res.status(200).json(pedidos)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Criar novo pedido
router.post("/", async (req, res) => {
  const valida = pedidoSchema.safeParse(req.body)
  if (!valida.success) {
    return res.status(400).json({ erro: valida.error })
  }

  const { clienteId, boloId, mensagem } = valida.data

  try {
    const pedido = await prisma.pedido.create({
      data: { clienteId, boloId, mensagem }
    })
    res.status(201).json(pedido)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Listar pedidos de um cliente específico
router.get("/:clienteId", async (req, res) => {
  const { clienteId } = req.params
  try {
    const pedidos = await prisma.pedido.findMany({
      where: { clienteId },
      include: { bolo: true }
    })
    res.status(200).json(pedidos)
  } catch (error) {
    res.status(400).json(error)
  }
})

// Atualizar pedido com resposta da confeitaria
router.patch("/:id", async (req, res) => {
  const { id } = req.params
  const { resposta } = req.body

  if (!resposta) return res.status(400).json({ erro: "Informe a resposta deste pedido" })

  try {
    const pedido = await prisma.pedido.update({
      where: { id: Number(id) },
      data: { resposta }
    })

    const dados = await prisma.pedido.findUnique({
      where: { id: Number(id) },
      include: { cliente: true }
    })

    enviaEmail(
      dados?.cliente.nome as string,
      dados?.cliente.email as string,
      dados?.mensagem as string,
      resposta
    )

    res.status(200).json(pedido)
  } catch (error) {
    res.status(400).json(error)
  }
})

// 🔥 Nova rota: Deletar pedido
router.delete("/:id", async (req, res) => {
  const { id } = req.params

  try {
    const pedido = await prisma.pedido.delete({
      where: { id: Number(id) }
    })
    res.status(200).json({ mensagem: "Pedido excluído com sucesso", pedido })
  } catch (error) {
    res.status(400).json({ erro: "Pedido não encontrado ou erro ao excluir", detalhes: error })
  }
})

export default router
