// server.js
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { MongoClient, ServerApiVersion, ObjectId } from 'mongodb'

const app = express()

// Middlewares obligatorios (pauta)
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Ruta raíz (pauta)
app.get('/', (req, res) => {
  res.status(200).send('Bienvenido al cine Iplacex')
})

// Variables de entorno
const URI = process.env.MONGODB_URI
const DB_NAME = process.env.DB_NAME || 'cine-db'
const PORT = process.env.PORT || 3000

if (!URI) {
  console.error('[Error] Debes configurar MONGODB_URI en .env')
  process.exit(1)
}

// Cliente oficial MongoDB (NO Mongoose)
const client = new MongoClient(URI, {
  serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }
})

let db

// Arrancar solo si conecta a Atlas (pauta)
async function start () {
  try {
    await client.connect()
    db = client.db(DB_NAME)
    await db.command({ ping: 1 })
    console.log('[OK] Conectado a MongoDB Atlas y base de datos:', db.databaseName)

    // ======= ENDPOINTS CINE (ejemplo CRUD Películas) =======

    // Crear película
    app.post('/api/pelicula', async (req, res) => {
      try {
        const { nombre, generos = [], anioEstreno } = req.body
        if (!nombre) return res.status(400).json({ message: 'El nombre es obligatorio' })
        const doc = { nombre, generos, anioEstreno: anioEstreno ? Number(anioEstreno) : undefined }
        const result = await db.collection('peliculas').insertOne(doc)
        return res.status(201).json({ _id: result.insertedId, ...doc })
      } catch (e) {
        return res.status(500).json({ message: 'Error al insertar', error: String(e) })
      }
    })

    // Listar películas
    app.get('/api/peliculas', async (req, res) => {
      try {
        const docs = await db.collection('peliculas').find().toArray()
        return res.status(200).json(docs)
      } catch (e) {
        return res.status(500).json({ message: 'Error al obtener', error: String(e) })
      }
    })

    // Obtener película por id
    app.get('/api/pelicula/:id', async (req, res) => {
      try {
        const { id } = req.params
        let oid
        try { oid = new ObjectId(id) } catch { return res.status(400).json({ message: 'Id mal formado' }) }
        const doc = await db.collection('peliculas').findOne({ _id: oid })
        if (!doc) return res.status(404).json({ message: 'Recurso no encontrado' })
        return res.status(200).json(doc)
      } catch (e) {
        return res.status(500).json({ message: 'Error al obtener', error: String(e) })
      }
    })

    // Actualizar película por id (PUT con $set)
    app.put('/api/pelicula/:id', async (req, res) => {
      try {
        const { id } = req.params
        let oid
        try { oid = new ObjectId(id) } catch { return res.status(400).json({ message: 'Id mal formado' }) }
        const updates = {}
        ;['nombre', 'generos', 'anioEstreno'].forEach(k => {
          if (req.body[k] !== undefined) updates[k] = k === 'anioEstreno' ? Number(req.body[k]) : req.body[k]
        })
        const result = await db.collection('peliculas').updateOne({ _id: oid }, { $set: updates })
        if (result.matchedCount === 0) return res.status(404).json({ message: 'Recurso no encontrado' })
        const updated = await db.collection('peliculas').findOne({ _id: oid })
        return res.status(200).json(updated)
      } catch (e) {
        return res.status(500).json({ message: 'Error al actualizar', error: String(e) })
      }
    })

    // Eliminar película por id
    app.delete('/api/pelicula/:id', async (req, res) => {
      try {
        const { id } = req.params
        let oid
        try { oid = new ObjectId(id) } catch { return res.status(400).json({ message: 'Id mal formado' }) }
        const result = await db.collection('peliculas').deleteOne({ _id: oid })
        if (result.deletedCount === 0) return res.status(404).json({ message: 'Recurso no encontrado' })
        return res.status(200).json({ message: 'Eliminado' })
      } catch (e) {
        return res.status(500).json({ message: 'Error al eliminar', error: String(e) })
      }
    })

    // ======= FIN ENDPOINTS =======m

    // Importante para Render: bind 0.0.0.0
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[OK] Servidor Express escuchando en puerto ${PORT}`)
    })
  } catch (err) {
    console.error('[Error] Conexión a MongoDB Atlas fallida:', err?.message || err)
    process.exit(1)
  }
}
start()
