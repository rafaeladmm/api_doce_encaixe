import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import routesCategorias from './routes/categorias';
import routesBolos from './routes/bolos';
import routesLogin from './routes/login'; // login de clientes
import routesClientes from './routes/clientes';
import routesPedidos from './routes/pedidos';
import routesDashboard from './routes/dashboard';
import routesAdminLogin from './routes/adminLogin'; // login de admin
import routesAdmins from './routes/admins';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

// Rotas da API
app.use("/categorias", routesCategorias);
app.use("/bolos", routesBolos);

// Clientes
app.use("/clientes/login", routesLogin); // login de clientes
app.use("/clientes", routesClientes); // CRUD clientes

// Pedidos e dashboard
app.use("/pedidos", routesPedidos);
app.use("/dashboard", routesDashboard);

// Admin
app.use("/adminLogin", routesAdminLogin); // login admin
app.use("/admins", routesAdmins); // CRUD admins

// Rota raiz apenas para teste
app.get('/', (req, res) => {
  res.send('API: Gestão de Bolos');
});

app.listen(port, () => {
  console.log(`Servidor rodando na porta: ${port}`);
});
