import jwt from "jsonwebtoken"
import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()
const router = Router()

router.post("/", async (req, res) => {
  const { email, senha } = req.body

  // mensagem padrão para evitar dicas de segurança
  const mensagemPadrao = "Login ou senha incorretos"

  if (!email || !senha) {
    return res.status(400).json({ erro: mensagemPadrao })
  }

  try {
    const cliente = await prisma.cliente.findFirst({ where: { email } })

    if (!cliente) return res.status(400).json({ erro: mensagemPadrao })

    // compara senha enviada com hash armazenado
    if (bcrypt.compareSync(senha, cliente.senha)) {
      const token = jwt.sign(
        {
          clienteLogadoId: cliente.id,
          clienteLogadoNome: cliente.nome
        },
        process.env.JWT_KEY as string,
        { expiresIn: "1h" }
      )

      res.status(200).json({
        id: cliente.id,
        nome: cliente.nome,
        email: cliente.email,
        token
      })
    } else {
      res.status(400).json({ erro: mensagemPadrao })
    }
  } catch (error) {
    res.status(400).json(error)
  }
})

export default router
