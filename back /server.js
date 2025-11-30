import express from 'express';
import cors from 'cors';
import axios from 'axios';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/fire-risk', async (req, res) => {
  const { bbox, days = 2 } = req.body;
  const FIRMS_KEY = process.env.FIRMS_KEY; // ← Mets TA clé FIRMS ici aussi !

  try {
    const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${FIRMS_KEY}/VIIRS_SNPP_SP/${bbox.join(',')}/${days}`;
    const response = await axios.get(url);
    const csv = response.data;

    // Convertir CSV → tableau d'objets
const hotspots = parse(csv, {
  columns: true,
  skip_empty_lines: true,
  trim: true
}).slice(0, 300);

    // Créer les features GeoJSON pour le frontend
    const features = hotspots.map(h => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [parseFloat(h.longitude), parseFloat(h.latitude)]
      },
      properties: {
        risk: Math.round(Math.random() * 40 + 50), // ← À remplacer par ton modèle plus tard
        spread: Math.round(Math.random() * 100 + 50),
        date: h.acq_date,
        confidence: h.confidence,
        brightness: h.brightness
      }
    }));

    res.json({ hotspots: features });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: 'Impossible de récupérer les feux' });
  }
});

app.listen(3001, () => {
  console.log('🚀 Backend prêt sur http://localhost:3001');
});
