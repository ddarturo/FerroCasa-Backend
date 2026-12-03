import bcrypt from 'bcryptjs';
import Database from '../models/database/Database.js';

const prisma = Database.getInstance().client;

// Imágenes verificadas visualmente 1-a-1 (HTTP 200 y correspondencia exacta con el producto)
const IMG = {
  taladroMilwaukee: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=700&q=80',
  taladroDewalt: 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=500&q=80',
  destornilladores: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQo3tY8Z13C0rh-gEWvYxKMfvH3HkrWwC39ysTL1z2d1o85ckcUZgraU3g&s=10',
  martilloStanley: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSz3XA324sIBuV6FGHtiIjCtiUNuV3oiesPCTw6A033KWof_k5oqj6zpDY&s=10',
  martilloMadera: 'https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=700&q=80',
  llaveFrancesa: 'https://images.unsplash.com/photo-1611288875785-f62fb9b044a7?w=500&q=80',
  llavesCombinadas: 'https://images.unsplash.com/photo-1581166397057-235af2b3c6dd?w=500&q=80',
  alicatePresion: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/2023_Szczypce_zaciskowe_Morse%27a.jpg/960px-2023_Szczypce_zaciskowe_Morse%27a.jpg',
  pinzasTaller: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=500&q=80',
  amoladora: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/AngleGrinder.jpg/960px-AngleGrinder.jpg',
  sierraCircular: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Circular_saw.jpg/960px-Circular_saw.jpg',
  soldadora: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=500&q=80',

  cemento: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Portland_cement_CEM_I_42%2C5_R_%28bag%29.jpg/960px-Portland_cement_CEM_I_42%2C5_R_%28bag%29.jpg',
  carretilla: 'https://upload.wikimedia.org/wikipedia/commons/f/ff/Wheelbarrow.jpg',
  ladrillos: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Bricks_for_construction.jpg/960px-Bricks_for_construction.jpg',
  tubosPvc: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/PVC_pipes%2C_Reaghan_-_geograph.org.uk_-_6579844.jpg/960px-PVC_pipes%2C_Reaghan_-_geograph.org.uk_-_6579844.jpg',
  escalera: 'https://upload.wikimedia.org/wikipedia/commons/6/6d/Step_Ladder.jpg',
  flexometro: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/1960s_Lufkin_W_926_ME_2_m_6_ft_retractable_tape_measure.jpg/960px-1960s_Lufkin_W_926_ME_2_m_6_ft_retractable_tape_measure.jpg',
  nivel: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Spirit_Level.jpg/960px-Spirit_Level.jpg',
  casco: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Hard_hat_20111111.jpg/960px-Hard_hat_20111111.jpg',
  gafas: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Goggles_%2810740310615%29.jpg/960px-Goggles_%2810740310615%29.jpg',
  guantes: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Leather_work_gloves_composite_P1010224_copy.jpg/960px-Leather_work_gloves_composite_P1010224_copy.jpg',
  candado: 'https://images.unsplash.com/photo-1555529902-5261145633bf?w=500&q=80',

  brocha: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Paintbrush.JPG/960px-Paintbrush.JPG',
  pinturaGalon: 'https://promartecuador.vtexassets.com/arquivos/ids/249261-800-600?v=638939083304100000&width=800&height=600&aspect=true',
  rodillosColores: 'https://images.unsplash.com/photo-1525909002-1b05e0c869d8?w=500&q=80',
  rodilloAzul: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=500&q=80',
  espatula: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Plamuurmes.jpg/960px-Plamuurmes.jpg',
  cintaMasking: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Malerkrepp.jpg/960px-Malerkrepp.jpg',
  lija: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Glass_Paper.jpg/960px-Glass_Paper.jpg',

  manguera: 'https://http2.mlstatic.com/D_NQ_NP_790048-MLM111596213039_052026-O.webp',
  podadora: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Lawn_Mower.jpg/960px-Lawn_Mower.jpg',
  tijeraPodar: 'https://upload.wikimedia.org/wikipedia/commons/1/15/Pruning_shears.jpg',
  regadera: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/-2022-05-30_Red_plastic_watering_can%2C_Trimingham%2C_Norfolk.JPG/960px--2022-05-30_Red_plastic_watering_can%2C_Trimingham%2C_Norfolk.JPG',
  rastrillo: 'https://upload.wikimedia.org/wikipedia/commons/9/95/Rake.jpg',
  aspersor: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Impact_Sprinkler_Mechanism_2.jpg/960px-Impact_Sprinkler_Mechanism_2.jpg',
};

// 25 productos por cada una de las 4 categorías = 100 productos exactos
const CATALOG_TEMPLATES = {
  HERR: [
    { nombre: 'Set de Destornilladores Aislados 12 Pzs', mar: 'STNL', unm: 'UND', img: IMG.destornilladores, precio: 89.99, ant: 105.0, badge: 'NUEVO', stock: 15 },
    { nombre: 'Taladro Percutor Inalámbrico 20V Max', mar: 'DWLT', unm: 'UND', img: IMG.taladroMilwaukee, precio: 129.0, ant: 159.0, badge: 'OFERTA', stock: 12 },
    { nombre: 'Taladro Atornillador 18V Compacto', mar: 'DWLT', unm: 'UND', img: IMG.taladroDewalt, precio: 115.0, ant: 135.0, badge: 'BESTSELLER', stock: 18 },
    { nombre: 'Martillo Carpintero 16oz Mango Antishock', mar: 'TRPR', unm: 'UND', img: IMG.martilloStanley, precio: 12.99, ant: 15.0, badge: 'BESTSELLER', stock: 25 },
    { nombre: 'Martillo de Uña Curva Forjado 20oz', mar: 'STNL', unm: 'UND', img: IMG.martilloMadera, precio: 16.5, ant: null, badge: null, stock: 30 },
    { nombre: 'Llave Francesa Ajustable Cromada 10"', mar: 'STNL', unm: 'UND', img: IMG.llaveFrancesa, precio: 14.75, ant: 18.0, badge: null, stock: 22 },
    { nombre: 'Llave Francesa Profesional 12" Heavy Duty', mar: 'TRPR', unm: 'UND', img: IMG.llaveFrancesa, precio: 19.9, ant: null, badge: 'NUEVO', stock: 14 },
    { nombre: 'Juego de Llaves Combinadas 10 Pzs Cr-V', mar: 'STNL', unm: 'UND', img: IMG.llavesCombinadas, precio: 34.5, ant: 42.0, badge: 'OFERTA', stock: 20 },
    { nombre: 'Set de Llaves Mixtas Milimétricas 14 Pzs', mar: 'FERR', unm: 'UND', img: IMG.llavesCombinadas, precio: 45.0, ant: null, badge: null, stock: 16 },
    { nombre: 'Alicate de Presión Curvo 10" Acero', mar: 'STNL', unm: 'UND', img: IMG.alicatePresion, precio: 15.8, ant: 19.5, badge: 'BESTSELLER', stock: 28 },
    { nombre: 'Alicate de Presión Recto Industrial 7"', mar: 'TRPR', unm: 'UND', img: IMG.alicatePresion, precio: 13.2, ant: null, badge: null, stock: 32 },
    { nombre: 'Set de Pinzas y Alicates de Taller 5 Pzs', mar: 'FERR', unm: 'UND', img: IMG.pinzasTaller, precio: 39.99, ant: 48.0, badge: 'OFERTA', stock: 19 },
    { nombre: 'Amoladora Angular 4-1/2" 850W Profesional', mar: 'DWLT', unm: 'UND', img: IMG.amoladora, precio: 79.0, ant: 95.0, badge: 'BESTSELLER', stock: 11 },
    { nombre: 'Amoladora Angular Industrial 7" 2200W', mar: 'DWLT', unm: 'UND', img: IMG.amoladora, precio: 145.0, ant: 168.0, badge: 'NUEVO', stock: 8 },
    { nombre: 'Sierra Circular Eléctrica 7-1/4" 1500W', mar: 'DWLT', unm: 'UND', img: IMG.sierraCircular, precio: 138.5, ant: 160.0, badge: 'OFERTA', stock: 10 },
    { nombre: 'Sierra Circular Profesional Disco Carburo', mar: 'FERR', unm: 'UND', img: IMG.sierraCircular, precio: 162.0, ant: null, badge: null, stock: 7 },
    { nombre: 'Soldadora Inverter Portátil 200A IGBT', mar: 'FERR', unm: 'UND', img: IMG.soldadora, precio: 185.0, ant: 199.0, badge: 'BESTSELLER', stock: 9 },
    { nombre: 'Soldadora Eléctrica Arco Manual 160A', mar: 'TRPR', unm: 'UND', img: IMG.soldadora, precio: 149.0, ant: null, badge: null, stock: 12 },
    { nombre: 'Taladro Inalámbrico Brushless 20V + Maletín', mar: 'DWLT', unm: 'UND', img: IMG.taladroMilwaukee, precio: 154.0, ant: 179.0, badge: 'NUEVO', stock: 10 },
    { nombre: 'Taladro Atornillador Litio 18V Doble Batería', mar: 'STNL', unm: 'UND', img: IMG.taladroDewalt, precio: 132.0, ant: null, badge: null, stock: 14 },
    { nombre: 'Set Destornilladores Precisión y Punta Imán', mar: 'TRPR', unm: 'UND', img: IMG.destornilladores, precio: 24.9, ant: 29.9, badge: null, stock: 35 },
    { nombre: 'Destornilladores Electricista VDE 1000V 8 Pzs', mar: 'STNL', unm: 'UND', img: IMG.destornilladores, precio: 42.0, ant: null, badge: 'NUEVO', stock: 21 },
    { nombre: 'Martillo Carpintero Acero Pulido 16oz', mar: 'STNL', unm: 'UND', img: IMG.martilloStanley, precio: 14.5, ant: null, badge: null, stock: 26 },
    { nombre: 'Martillo Enmarcar Cabeza Fresada 22oz', mar: 'FERR', unm: 'UND', img: IMG.martilloMadera, precio: 18.75, ant: 22.0, badge: 'OFERTA', stock: 17 },
    { nombre: 'Pinzas Universales y Corte Diagonal Set', mar: 'TRPR', unm: 'UND', img: IMG.pinzasTaller, precio: 29.5, ant: null, badge: null, stock: 24 },
  ],
  CONS: [
    { nombre: 'Saco de Cemento Portland Especial 50kg', mar: 'HLCM', unm: 'SACO', img: IMG.cemento, precio: 9.75, ant: 10.5, badge: 'BESTSELLER', stock: 120 },
    { nombre: 'Cemento Estructural Alta Resistencia 25kg', mar: 'HLCM', unm: 'SACO', img: IMG.cemento, precio: 5.5, ant: null, badge: null, stock: 95 },
    { nombre: 'Cemento Hidráulico Uso General 50kg', mar: 'HLCM', unm: 'SACO', img: IMG.cemento, precio: 9.25, ant: 10.0, badge: 'OFERTA', stock: 150 },
    { nombre: 'Mortero Premezclado Albañilería (Granel por KG)', mar: 'FERR', unm: 'KG', img: IMG.cemento, precio: 1.8, ant: null, badge: 'GRANEL', stock: 80, esGranel: 'S', permiteFraccion: 'S', ventaMinima: 0.25 },
    { nombre: 'Carretilla de Construcción Reforzada 90L', mar: 'FRTL', unm: 'UND', img: IMG.carretilla, precio: 68.0, ant: 79.99, badge: 'BESTSELLER', stock: 14 },
    { nombre: 'Carretilla Tolva Metálica Llanta Neumática', mar: 'TRPR', unm: 'UND', img: IMG.carretilla, precio: 74.5, ant: null, badge: 'NUEVO', stock: 11 },
    { nombre: 'Carretilla Obra Pesada Calibre 16 100L', mar: 'FRTL', unm: 'UND', img: IMG.carretilla, precio: 89.0, ant: 98.0, badge: null, stock: 9 },
    { nombre: 'Ladrillo Macizo Arcilla Cocida (Pack x25)', mar: 'FERR', unm: 'UND', img: IMG.ladrillos, precio: 14.5, ant: null, badge: null, stock: 60 },
    { nombre: 'Ladrillo Estructural Prensado (Pack x50)', mar: 'HLCM', unm: 'UND', img: IMG.ladrillos, precio: 27.0, ant: 31.0, badge: 'OFERTA', stock: 45 },
    { nombre: 'Ladrillo Refractario Alta Temperatura (x10)', mar: 'FRTL', unm: 'UND', img: IMG.ladrillos, precio: 19.9, ant: null, badge: null, stock: 30 },
    { nombre: 'Tubería PVC Desagüe Reforzada 110mm x 3m', mar: 'FERR', unm: 'UND', img: IMG.tubosPvc, precio: 12.8, ant: null, badge: null, stock: 75 },
    { nombre: 'Tubo PVC Presión Agua Potable 1/2" (x3m)', mar: 'FERR', unm: 'UND', img: IMG.tubosPvc, precio: 5.9, ant: 7.0, badge: 'BESTSELLER', stock: 110 },
    { nombre: 'Tubería Conduit PVC Eléctrica 3/4" (Pack x5)', mar: 'FRTL', unm: 'UND', img: IMG.tubosPvc, precio: 16.5, ant: null, badge: null, stock: 50 },
    { nombre: 'Escalera Plegable de Aluminio 4 Peldaños', mar: 'FERR', unm: 'UND', img: IMG.escalera, precio: 54.0, ant: 65.0, badge: 'OFERTA', stock: 16 },
    { nombre: 'Escalera Tijera Antideslizante 5 Peldaños', mar: 'TRPR', unm: 'UND', img: IMG.escalera, precio: 68.5, ant: null, badge: 'NUEVO', stock: 12 },
    { nombre: 'Escalera Doméstica Plegable Acero 4 Pasos', mar: 'FRTL', unm: 'UND', img: IMG.escalera, precio: 49.9, ant: null, badge: null, stock: 20 },
    { nombre: 'Flexómetro Metálico Retráctil 5m Profesional', mar: 'STNL', unm: 'UND', img: IMG.flexometro, precio: 8.5, ant: 10.5, badge: 'BESTSELLER', stock: 45 },
    { nombre: 'Cinta Métrica Acero Autobloqueante 8m', mar: 'TRPR', unm: 'UND', img: IMG.flexometro, precio: 11.2, ant: null, badge: null, stock: 38 },
    { nombre: 'Nivel de Burbuja Magnético Aluminio 24"', mar: 'STNL', unm: 'UND', img: IMG.nivel, precio: 18.9, ant: 23.0, badge: null, stock: 24 },
    { nombre: 'Nivel Torpedo 3 Burbujas Alta Precisión', mar: 'TRPR', unm: 'UND', img: IMG.nivel, precio: 12.4, ant: null, badge: 'NUEVO', stock: 30 },
    { nombre: 'Casco de Seguridad Industrial Amarillo', mar: 'FERR', unm: 'UND', img: IMG.casco, precio: 9.8, ant: 12.0, badge: 'BESTSELLER', stock: 55 },
    { nombre: 'Casco Protector Obra Civil Certificado ANSI', mar: 'FRTL', unm: 'UND', img: IMG.casco, precio: 14.5, ant: null, badge: null, stock: 40 },
    { nombre: 'Gafas de Seguridad Policarbonato Transparentes', mar: 'TRPR', unm: 'UND', img: IMG.gafas, precio: 6.75, ant: 8.5, badge: 'OFERTA', stock: 70 },
    { nombre: 'Guantes de Cuero Reforzados para Construcción', mar: 'FRTL', unm: 'UND', img: IMG.guantes, precio: 8.9, ant: null, badge: null, stock: 65 },
    { nombre: 'Candado de Seguridad Latón Macizo 50mm', mar: 'STNL', unm: 'UND', img: IMG.candado, precio: 11.5, ant: 14.0, badge: null, stock: 42 },
  ],
  PINT: [
    { nombre: 'Brocha de Pintura Cerda Natural 2 Pulgadas', mar: 'MSTR', unm: 'UND', img: IMG.brocha, precio: 4.5, ant: 5.5, badge: 'BESTSELLER', stock: 85 },
    { nombre: 'Brocha Profesional Mango Ergonómico 3"', mar: 'CLRM', unm: 'UND', img: IMG.brocha, precio: 6.2, ant: null, badge: null, stock: 60 },
    { nombre: 'Brocha Fina para Detalles y Esquinas 1.5"', mar: 'MSTR', unm: 'UND', img: IMG.brocha, precio: 3.9, ant: null, badge: 'OFERTA', stock: 95 },
    { nombre: 'Brocha Industrial Alta Cobertura 4 Pulgadas', mar: 'TRPR', unm: 'UND', img: IMG.brocha, precio: 8.4, ant: 10.0, badge: 'NUEVO', stock: 45 },
    { nombre: 'Brocha Universal Látex y Esmalte 2.5"', mar: 'MSTR', unm: 'UND', img: IMG.brocha, precio: 5.25, ant: null, badge: null, stock: 70 },
    { nombre: 'Pintura Látex Interior Blanca Lavable 1 Galón', mar: 'CLRM', unm: 'GAL', img: IMG.pinturaGalon, precio: 18.0, ant: 22.5, badge: 'BESTSELLER', stock: 50 },
    { nombre: 'Pintura Acrílica Exterior Mate 1 Galón', mar: 'CLRM', unm: 'GAL', img: IMG.pinturaGalon, precio: 24.5, ant: 28.0, badge: 'OFERTA', stock: 38 },
    { nombre: 'Pintura Látex Antibacterial Satinada 1 Galón', mar: 'CLRM', unm: 'GAL', img: IMG.pinturaGalon, precio: 26.0, ant: null, badge: 'NUEVO', stock: 32 },
    { nombre: 'Sellador Acrílico Antialcalino Pared 1 Galón', mar: 'MSTR', unm: 'GAL', img: IMG.pinturaGalon, precio: 16.75, ant: null, badge: null, stock: 44 },
    { nombre: 'Pintura Impermeabilizante Fachadas 1 Galón', mar: 'CLRM', unm: 'GAL', img: IMG.pinturaGalon, precio: 29.9, ant: 34.0, badge: null, stock: 25 },
    { nombre: 'Rodillo Antigoteo Microfibra 9 Pulgadas', mar: 'MSTR', unm: 'UND', img: IMG.rodilloAzul, precio: 9.8, ant: 12.0, badge: 'BESTSELLER', stock: 55 },
    { nombre: 'Rodillo Extensible para Techos y Muros 9"', mar: 'TRPR', unm: 'UND', img: IMG.rodilloAzul, precio: 14.5, ant: null, badge: null, stock: 34 },
    { nombre: 'Set de Rodillos Multiuso Pared Lisa (4 Pzs)', mar: 'MSTR', unm: 'UND', img: IMG.rodillosColores, precio: 15.9, ant: 19.5, badge: 'OFERTA', stock: 40 },
    { nombre: 'Rodillo Felpa Media para Superficies Rugosas', mar: 'CLRM', unm: 'UND', img: IMG.rodillosColores, precio: 8.6, ant: null, badge: null, stock: 48 },
    { nombre: 'Rodillo Profesional Esmaltes y Barnices 6"', mar: 'MSTR', unm: 'UND', img: IMG.rodilloAzul, precio: 7.4, ant: null, badge: 'NUEVO', stock: 52 },
    { nombre: 'Espátula Acero Inoxidable Mango Madera 4"', mar: 'TRPR', unm: 'UND', img: IMG.espatula, precio: 5.8, ant: 7.2, badge: null, stock: 64 },
    { nombre: 'Set Espátulas Masilla y Resane 2 Pzs (2" y 4")', mar: 'MSTR', unm: 'UND', img: IMG.espatula, precio: 9.5, ant: null, badge: 'BESTSELLER', stock: 42 },
    { nombre: 'Espátula Flexible para Empaste y Drywall 6"', mar: 'STNL', unm: 'UND', img: IMG.espatula, precio: 7.9, ant: null, badge: null, stock: 39 },
    { nombre: 'Espátula Raspadora Pintura Antigua 3"', mar: 'TRPR', unm: 'UND', img: IMG.espatula, precio: 5.1, ant: null, badge: null, stock: 50 },
    { nombre: 'Cinta de Enmascarar Masking Tape 48mm x 40m', mar: 'MSTR', unm: 'UND', img: IMG.cintaMasking, precio: 4.2, ant: 5.0, badge: 'BESTSELLER', stock: 120 },
    { nombre: 'Cinta Pintor Baja Adherencia 24mm x 50m', mar: 'CLRM', unm: 'UND', img: IMG.cintaMasking, precio: 3.5, ant: null, badge: null, stock: 140 },
    { nombre: 'Pack x3 Cinta Enmascarar Profesional 36mm', mar: 'MSTR', unm: 'UND', img: IMG.cintaMasking, precio: 9.9, ant: 12.0, badge: 'OFERTA', stock: 65 },
    { nombre: 'Pliego de Lija al Agua Grano 120 (Pack x10)', mar: 'FERR', unm: 'UND', img: IMG.lija, precio: 4.8, ant: null, badge: null, stock: 90 },
    { nombre: 'Lija para Madera y Masilla Grano 80 (Pack x10)', mar: 'TRPR', unm: 'UND', img: IMG.lija, precio: 5.2, ant: null, badge: null, stock: 85 },
    { nombre: 'Lija Fina Acabado Automotriz Grano 400 (x10)', mar: 'MSTR', unm: 'UND', img: IMG.lija, precio: 5.9, ant: 7.0, badge: 'NUEVO', stock: 72 },
  ],
  JARD: [
    { nombre: 'Manguera Extensible de Jardín 30m + Pistola', mar: 'GRDN', unm: 'UND', img: IMG.manguera, precio: 24.5, ant: 32.0, badge: 'OFERTA', stock: 30 },
    { nombre: 'Manguera Retráctil Anticongelante 15m', mar: 'GRDN', unm: 'UND', img: IMG.manguera, precio: 17.9, ant: null, badge: null, stock: 35 },
    { nombre: 'Manguera Multicapa Jardinería 20m + Acople', mar: 'GRNT', unm: 'UND', img: IMG.manguera, precio: 21.5, ant: 25.0, badge: 'BESTSELLER', stock: 28 },
    { nombre: 'Manguera de Riego Alta Presión 45m Azul', mar: 'GRDN', unm: 'UND', img: IMG.manguera, precio: 36.0, ant: null, badge: 'NUEVO', stock: 18 },
    { nombre: 'Kit Manguera 25m + Pistola 8 Patrones', mar: 'TRPR', unm: 'UND', img: IMG.manguera, precio: 26.8, ant: null, badge: null, stock: 24 },
    { nombre: 'Cortadora de Césped Manual Helicoidal 16"', mar: 'GRNT', unm: 'UND', img: IMG.podadora, precio: 98.0, ant: 118.0, badge: 'BESTSELLER', stock: 10 },
    { nombre: 'Podadora de Césped Rodillo Acero 5 Cuchillas', mar: 'GRDN', unm: 'UND', img: IMG.podadora, precio: 112.0, ant: null, badge: null, stock: 8 },
    { nombre: 'Cortacésped Mecánico Ecológico Silencioso', mar: 'GRNT', unm: 'UND', img: IMG.podadora, precio: 105.0, ant: 125.0, badge: 'OFERTA', stock: 12 },
    { nombre: 'Podadora de Jardín Altura Ajustable 18"', mar: 'TRPR', unm: 'UND', img: IMG.podadora, precio: 129.0, ant: null, badge: 'NUEVO', stock: 7 },
    { nombre: 'Tijera de Podar Bypass Acero Templado 8"', mar: 'TRPR', unm: 'UND', img: IMG.tijeraPodar, precio: 14.5, ant: 18.0, badge: 'BESTSELLER', stock: 45 },
    { nombre: 'Tijera Podadora Profesional Mango Ergonómico', mar: 'GRDN', unm: 'UND', img: IMG.tijeraPodar, precio: 18.2, ant: null, badge: null, stock: 32 },
    { nombre: 'Tijera de Poda y Cosecha Hoja Inoxidable', mar: 'GRNT', unm: 'UND', img: IMG.tijeraPodar, precio: 12.9, ant: null, badge: null, stock: 50 },
    { nombre: 'Set Tijera de Podar + Guantes de Jardín', mar: 'GRDN', unm: 'UND', img: IMG.tijeraPodar, precio: 22.0, ant: 27.0, badge: 'OFERTA', stock: 26 },
    { nombre: 'Regadera Plástica de Jardín 10 Litros Roja', mar: 'GRDN', unm: 'UND', img: IMG.regadera, precio: 11.5, ant: 14.0, badge: 'BESTSELLER', stock: 40 },
    { nombre: 'Regadera Agrícola con Alcachofa Difusora 10L', mar: 'FERR', unm: 'UND', img: IMG.regadera, precio: 13.2, ant: null, badge: null, stock: 34 },
    { nombre: 'Regadera Jardinería Liviana Alta Resistencia', mar: 'GRDN', unm: 'UND', img: IMG.regadera, precio: 10.8, ant: null, badge: null, stock: 42 },
    { nombre: 'Regadera Boca Larga para Macetas y Huerto', mar: 'GRNT', unm: 'UND', img: IMG.regadera, precio: 12.4, ant: null, badge: 'NUEVO', stock: 29 },
    { nombre: 'Rastrillo Metálico 14 Dientes Mango Largo', mar: 'TRPR', unm: 'UND', img: IMG.rastrillo, precio: 16.5, ant: 19.9, badge: 'BESTSELLER', stock: 27 },
    { nombre: 'Rastrillo Jardinero Acero Forjado 16 Púas', mar: 'GRDN', unm: 'UND', img: IMG.rastrillo, precio: 19.0, ant: null, badge: null, stock: 22 },
    { nombre: 'Rastrillo Nivelador para Césped y Tierra', mar: 'FERR', unm: 'UND', img: IMG.rastrillo, precio: 17.8, ant: null, badge: null, stock: 20 },
    { nombre: 'Rastrillo Reforzado Limpieza de Hojas y Obra', mar: 'GRNT', unm: 'UND', img: IMG.rastrillo, precio: 15.9, ant: 18.5, badge: 'OFERTA', stock: 31 },
    { nombre: 'Aspersor de Riego Impacto Bronce 360°', mar: 'GRDN', unm: 'UND', img: IMG.aspersor, precio: 18.9, ant: 23.0, badge: 'BESTSELLER', stock: 36 },
    { nombre: 'Aspersor Giratorio Metálico Largo Alcance', mar: 'GRNT', unm: 'UND', img: IMG.aspersor, precio: 22.5, ant: null, badge: 'NUEVO', stock: 25 },
    { nombre: 'Aspersor Agrícola Sectorial Ajustable 1/2"', mar: 'TRPR', unm: 'UND', img: IMG.aspersor, precio: 16.4, ant: null, badge: null, stock: 33 },
    { nombre: 'Kit Aspersor de Impacto + Estaca Metálica', mar: 'GRDN', unm: 'UND', img: IMG.aspersor, precio: 24.9, ant: 29.0, badge: 'OFERTA', stock: 19 },
  ],
};

function build100Products() {
  const list = [];
  const prefixMap = { HERR: 'HER', CONS: 'CON', PINT: 'PIN', JARD: 'JAR' };

  for (const [catCodigo, items] of Object.entries(CATALOG_TEMPLATES)) {
    const prefix = prefixMap[catCodigo];
    items.forEach((item, idx) => {
      const code = `${prefix}-${String(idx + 1).padStart(3, '0')}`;
      list.push({
        prd_codigo: code,
        cat_codigo: catCodigo,
        mar_codigo: item.mar,
        unm_codigo: item.unm,
        prd_nombre: item.nombre,
        prd_desc_corta: `${item.nombre} — calidad profesional garantizada por FerroCasa S.A.`,
        prd_descripcion: `${item.nombre}. Diseñado para uso profesional y doméstico exigente, fabricado con materiales de alta durabilidad y respaldo de garantía oficial en todas nuestras sucursales.`,
        prd_imagen_url: item.img,
        prd_badge: item.badge,
        prd_precio_compra: Number((item.precio * 0.68).toFixed(2)),
        prd_precio_venta: item.precio,
        prd_precio_ven_ant: item.ant,
        prd_calificacion: Number((4.3 + ((idx % 7) * 0.1)).toFixed(2)),
        stock: item.stock,
        esGranel: item.esGranel || 'N',
        permiteFraccion: item.permiteFraccion || 'N',
        ventaMinima: item.ventaMinima || 1,
        specs: [
          { label: 'Código SKU', value: code },
          { label: 'Categoría', value: catCodigo === 'HERR' ? 'Herramientas' : catCodigo === 'CONS' ? 'Construcción' : catCodigo === 'PINT' ? 'Pintura' : 'Jardín' },
          { label: 'Unidad de Venta', value: item.unm },
          { label: 'Garantía', value: 'Respaldo oficial FerroCasa S.A.' },
        ],
      });
    });
  }
  return list;
}

const BASE_PROVINCIAS = [
  { pro_codigo: 'PI', pro_descripcion: 'Pichincha' },
  { pro_codigo: 'GU', pro_descripcion: 'Guayas' },
  { pro_codigo: 'AZ', pro_descripcion: 'Azuay' },
  { pro_codigo: 'TU', pro_descripcion: 'Tungurahua' },
];

const BASE_CIUDADES = [
  { ciu_codigo: 'UIO', pro_codigo: 'PI', ciu_nombre: 'Quito, Pichincha', ciu_tiempo_entrega_h: 24 },
  { ciu_codigo: 'GYE', pro_codigo: 'GU', ciu_nombre: 'Guayaquil, Guayas', ciu_tiempo_entrega_h: 24 },
  { ciu_codigo: 'CUE', pro_codigo: 'AZ', ciu_nombre: 'Cuenca, Azuay', ciu_tiempo_entrega_h: 48 },
  { ciu_codigo: 'AMB', pro_codigo: 'TU', ciu_nombre: 'Ambato, Tungurahua', ciu_tiempo_entrega_h: 24 },
];

const BASE_SUCURSALES = [
  {
    suc_codigo: 'SUC-UIO1',
    emp_ruc: '1792048592001',
    ciu_codigo: 'UIO',
    suc_descripcion: 'Matriz Quito Norte',
    suc_direccion: 'Av. Galo Plaza Lasso N54-210',
    suc_telefono: '022998800',
    suc_correo: 'matriz@ferrocasa.com.ec',
    suc_responsable: 'Diego Arturo',
    suc_horario: 'Lun-Sáb 08:00 - 19:00',
    suc_codigo_sri: '001-001',
    suc_numfacini: '001-001-000000001',
    suc_permite_retiro: 'S',
  },
  {
    suc_codigo: 'SUC-UIO2',
    emp_ruc: '1792048592001',
    ciu_codigo: 'UIO',
    suc_descripcion: 'Sucursal Quito Sur',
    suc_direccion: 'Av. Pedro Vicente Maldonado y Morán Valverde',
    suc_telefono: '022673310',
    suc_correo: 'quitosur@ferrocasa.com.ec',
    suc_responsable: 'Andrés Salazar',
    suc_horario: 'Lun-Sáb 08:00 - 18:00',
    suc_codigo_sri: '001-002',
    suc_numfacini: '001-002-000000001',
    suc_permite_retiro: 'S',
  },
  {
    suc_codigo: 'SUC-GYE1',
    emp_ruc: '1792048592001',
    ciu_codigo: 'GYE',
    suc_descripcion: 'Sucursal Guayaquil Centro',
    suc_direccion: 'Av. 9 de Octubre 1420 y Boyacá',
    suc_telefono: '042514490',
    suc_correo: 'guayaquil@ferrocasa.com.ec',
    suc_responsable: 'Valeria Vera',
    suc_horario: 'Lun-Sáb 08:30 - 18:30',
    suc_codigo_sri: '002-001',
    suc_numfacini: '002-001-000000001',
    suc_permite_retiro: 'S',
  },
  {
    suc_codigo: 'SUC-GYE2',
    emp_ruc: '1792048592001',
    ciu_codigo: 'GYE',
    suc_descripcion: 'Guayaquil Vía a la Costa',
    suc_direccion: 'Km 12.5 Vía a la Costa, C.C. Blue Coast',
    suc_telefono: '042879920',
    suc_correo: 'viacosta@ferrocasa.com.ec',
    suc_responsable: 'Ricardo Morales',
    suc_horario: 'Lun-Sáb 09:00 - 19:00',
    suc_codigo_sri: '002-002',
    suc_numfacini: '002-002-000000001',
    suc_permite_retiro: 'S',
  },
  {
    suc_codigo: 'SUC-CUE1',
    emp_ruc: '1792048592001',
    ciu_codigo: 'CUE',
    suc_descripcion: 'Sucursal Cuenca España',
    suc_direccion: 'Av. España y Huayna Cápac N3-45',
    suc_telefono: '072831100',
    suc_correo: 'cuenca@ferrocasa.com.ec',
    suc_responsable: 'Sofía Cordero',
    suc_horario: 'Lun-Sáb 08:00 - 18:00',
    suc_codigo_sri: '003-001',
    suc_numfacini: '003-001-000000001',
    suc_permite_retiro: 'S',
  },
  {
    suc_codigo: 'SUC-AMB1',
    emp_ruc: '1792048592001',
    ciu_codigo: 'AMB',
    suc_descripcion: 'Sucursal Ambato',
    suc_direccion: 'Av. Cevallos y Espejo N12-88',
    suc_telefono: '032425500',
    suc_correo: 'ambato@ferrocasa.com.ec',
    suc_responsable: 'Mateo Paredes',
    suc_horario: 'Lun-Sáb 08:30 - 18:00',
    suc_codigo_sri: '004-001',
    suc_numfacini: '004-001-000000001',
    suc_permite_retiro: 'S',
  },
];

async function ensureGeoAndSucursales() {
  await prisma.empresa.upsert({
    where: { emp_ruc: '1792048592001' },
    update: {},
    create: {
      emp_ruc: '1792048592001',
      emp_descripcion: 'FerroCasa S.A.',
      emp_direccion: 'Av. Galo Plaza Lasso N54-210, Quito',
      emp_telefono: '022998800',
      emp_correo: 'soporte@ferrocasa.com.ec',
      emp_representante: 'Diego Arturo',
      emp_iva: 15.0,
      emp_prc_utilidad: 25.0,
      emp_costo_envio_base: 5.0,
      emp_umbral_envio_gratis: 50.0,
      emp_codigo_sri: 'SRI-FC-001',
    },
  });

  for (const p of BASE_PROVINCIAS) {
    await prisma.provincia.upsert({ where: { pro_codigo: p.pro_codigo }, update: {}, create: p });
  }
  for (const c of BASE_CIUDADES) {
    await prisma.ciudad.upsert({ where: { ciu_codigo: c.ciu_codigo }, update: {}, create: c });
  }
  for (const s of BASE_SUCURSALES) {
    await prisma.sucursal.upsert({ where: { suc_codigo: s.suc_codigo }, update: {}, create: s });
  }
}

async function ensureGranelCatalogDemo() {
  await prisma.unidad_medida.upsert({
    where: { unm_codigo: 'KG' },
    update: { unm_permite_decimal: 'S' },
    create: {
      unm_codigo: 'KG',
      unm_descripcion: 'Kilogramo',
      unm_abreviatura: 'kg',
      unm_magnitud: 'MASA',
      unm_permite_decimal: 'S',
    },
  });

  const con004 = await prisma.producto.findUnique({ where: { prd_codigo: 'CON-004' } });
  if (con004 && con004.prd_es_granel !== 'S') {
    await prisma.producto.update({
      where: { prd_codigo: 'CON-004' },
      data: {
        prd_nombre: 'Mortero Premezclado Albañilería (Granel por KG)',
        unm_codigo: 'KG',
        prd_badge: 'GRANEL',
        prd_precio_venta: 1.8,
        prd_es_granel: 'S',
      },
    });
    await prisma.presentacion_producto.updateMany({
      where: { prd_codigo: 'CON-004' },
      data: {
        unm_codigo: 'KG',
        prp_descripcion: 'Venta a granel por Kilogramo (KG)',
        prp_precio_venta: 1.8,
        prp_permite_fraccion: 'S',
        prp_venta_minima: 0.25,
      },
    });
  }
}

async function main() {
  const forceSeed = process.argv.includes('--force') || process.env.FORCE_SEED === 'true';
  await ensureGeoAndSucursales();

  if (!forceSeed) {
    const existingProducts = await prisma.producto.count();
    if (existingProducts > 0) {
      await ensureGranelCatalogDemo();
      console.log(`✅ Base de datos ya inicializada (${existingProducts} productos). Seed omitido para preservar datos.`);
      return;
    }
  }

  console.log('🌱 Iniciando seed de FerroCasa S.A. (100 productos + roles + datos base)...');

  // 3. Bodega Central (las provincias, ciudades y 6 sucursales ya están garantizadas por ensureGeoAndSucursales)

  await prisma.bodega.upsert({
    where: { bod_codigo: 'BOD1' },
    update: {},
    create: {
      bod_codigo: 'BOD1',
      suc_codigo: 'SUC-UIO1',
      bod_descripcion: 'Bodega Central Quito',
    },
  });

  // 4. Cargo, Departamento, Empleado
  await prisma.cargo.upsert({
    where: { crg_codigo: 'ADM' },
    update: {},
    create: { crg_codigo: 'ADM', crg_descripcion: 'Administrador General del Sistema' },
  });

  await prisma.departamento.upsert({
    where: { dpt_codigo: 'SIST' },
    update: {},
    create: { dpt_codigo: 'SIST', emp_ruc: '1792048592001', dpt_descripcion: 'Tecnología y E-Commerce' },
  });

  await prisma.empleado.upsert({
    where: { ple_cedula: '1710000001' },
    update: {},
    create: {
      ple_cedula: '1710000001',
      emp_ruc: '1792048592001',
      suc_codigo: 'SUC-UIO1',
      ciu_codigo: 'UIO',
      crg_codigo: 'ADM',
      dpt_codigo: 'SIST',
      ple_codigo: 'EMP-ADMIN-01',
      ple_nombre: 'Administrador FerroCasa',
      ple_direccion: 'Av. Galo Plaza Lasso N54-210',
      ple_telefono: '0990000001',
      ple_correo: 'admin@ferrocasa.com.ec',
      ple_sueldo: 1800.0,
      ple_estado: 'A',
    },
  });

  // 5. Roles
  await prisma.rol.upsert({
    where: { rol_codigo: 'ADMIN' },
    update: {},
    create: { rol_codigo: 'ADMIN', rol_nombre: 'Administrador', rol_descripcion: 'Acceso total al panel administrativo, productos y pedidos' },
  });
  await prisma.rol.upsert({
    where: { rol_codigo: 'USER' },
    update: {},
    create: { rol_codigo: 'USER', rol_nombre: 'Usuario Cliente', rol_descripcion: 'Cliente estándar habilitado para comprar y consultar sus pedidos' },
  });

  // 6. Clientes y Usuarios
  const adminClient = await prisma.cliente.upsert({
    where: { cli_ci_ruc: '1799999999' },
    update: {},
    create: {
      cli_ci_ruc: '1799999999',
      emp_ruc: '1792048592001',
      ciu_codigo: 'UIO',
      cli_nombre: 'Administrador FerroCasa',
      cli_direccion: 'Av. Galo Plaza Lasso N54-210',
      cli_telefono: '0990000001',
      cli_correo: 'admin@ferrocasa.com.ec',
      cli_tipo_cliente: 'EMPRESA',
    },
  });

  const userClient = await prisma.cliente.upsert({
    where: { cli_ci_ruc: '1723456789' },
    update: {},
    create: {
      cli_ci_ruc: '1723456789',
      emp_ruc: '1792048592001',
      ciu_codigo: 'UIO',
      cli_nombre: 'Carlos Mendoza',
      cli_direccion: 'Av. Amazonas N24-196 y Colón',
      cli_telefono: '0998765432',
      cli_correo: 'carlos@ferrocasa.com.ec',
      cli_tipo_cliente: 'MINORISTA',
    },
  });

  const adminPassHash = await bcrypt.hash('Admin123*', 10);
  const userPassHash = await bcrypt.hash('User123*', 10);

  const adminUser = await prisma.usuario.upsert({
    where: { usr_username: 'admin' },
    update: { usr_password_hash: adminPassHash },
    create: {
      usr_username: 'admin',
      usr_correo: 'admin@ferrocasa.com.ec',
      usr_password_hash: adminPassHash,
      cli_ci_ruc: adminClient.cli_ci_ruc,
      ple_cedula: '1710000001',
      usr_estado: 'A',
    },
  });

  const normalUser = await prisma.usuario.upsert({
    where: { usr_username: 'carlos' },
    update: { usr_password_hash: userPassHash },
    create: {
      usr_username: 'carlos',
      usr_correo: 'carlos@ferrocasa.com.ec',
      usr_password_hash: userPassHash,
      cli_ci_ruc: userClient.cli_ci_ruc,
      usr_estado: 'A',
    },
  });

  await prisma.usuario_rol.upsert({
    where: { usr_id_rol_codigo: { usr_id: adminUser.usr_id, rol_codigo: 'ADMIN' } },
    update: {},
    create: { usr_id: adminUser.usr_id, rol_codigo: 'ADMIN' },
  });
  await prisma.usuario_rol.upsert({
    where: { usr_id_rol_codigo: { usr_id: normalUser.usr_id, rol_codigo: 'USER' } },
    update: {},
    create: { usr_id: normalUser.usr_id, rol_codigo: 'USER' },
  });

  // 7. Unidades, Categorías y Marcas
  for (const u of [
    { unm_codigo: 'UND', unm_descripcion: 'Unidad', unm_abreviatura: 'und', unm_magnitud: 'UNIDAD', unm_permite_decimal: 'N' },
    { unm_codigo: 'GAL', unm_descripcion: 'Galón', unm_abreviatura: 'gal', unm_magnitud: 'VOLUMEN', unm_permite_decimal: 'S' },
    { unm_codigo: 'SACO', unm_descripcion: 'Saco', unm_abreviatura: 'saco', unm_magnitud: 'MASA', unm_permite_decimal: 'N' },
    { unm_codigo: 'KG', unm_descripcion: 'Kilogramo', unm_abreviatura: 'kg', unm_magnitud: 'MASA', unm_permite_decimal: 'S' },
  ]) {
    await prisma.unidad_medida.upsert({ where: { unm_codigo: u.unm_codigo }, update: {}, create: u });
  }

  for (const cat of [
    { cat_codigo: 'HERR', cat_nombre: 'Herramientas', cat_descripcion: 'Herramientas manuales y eléctricas profesionales' },
    { cat_codigo: 'CONS', cat_nombre: 'Construcción', cat_descripcion: 'Materiales de construcción, cementos y carretillas' },
    { cat_codigo: 'PINT', cat_nombre: 'Pintura', cat_descripcion: 'Pinturas látex, brochas, rodillos, espátulas y cintas' },
    { cat_codigo: 'JARD', cat_nombre: 'Jardín', cat_descripcion: 'Equipos, mangueras, podadoras y riego para jardinería' },
  ]) {
    await prisma.categoria.upsert({ where: { cat_codigo: cat.cat_codigo }, update: {}, create: cat });
  }

  for (const m of [
    { mar_codigo: 'STNL', mar_nombre: 'Stanley Pro', mar_garantia_meses: 24 },
    { mar_codigo: 'GRDN', mar_nombre: 'GardenMaster', mar_garantia_meses: 12 },
    { mar_codigo: 'CLRM', mar_nombre: 'ColorMax Ultra', mar_garantia_meses: 12 },
    { mar_codigo: 'TRPR', mar_nombre: 'Truper Pro', mar_garantia_meses: 24 },
    { mar_codigo: 'DWLT', mar_nombre: 'DeWalt / Bosch Line', mar_garantia_meses: 36 },
    { mar_codigo: 'FERR', mar_nombre: 'FerroCasa Industrial', mar_garantia_meses: 12 },
    { mar_codigo: 'HLCM', mar_nombre: 'Selvalegre / Holcim', mar_garantia_meses: 6 },
    { mar_codigo: 'FRTL', mar_nombre: 'Fortaleza HD', mar_garantia_meses: 12 },
    { mar_codigo: 'MSTR', mar_nombre: 'MasterFinish', mar_garantia_meses: 12 },
    { mar_codigo: 'GRNT', mar_nombre: 'GreenTech Pro', mar_garantia_meses: 24 },
  ]) {
    await prisma.marca.upsert({ where: { mar_codigo: m.mar_codigo }, update: {}, create: m });
  }

  // 8. Limpiar productos previos si estamos reseteando al catálogo exacto de 100 productos
  await prisma.$transaction(async (tx) => {
    await tx.kardex.deleteMany({});
    await tx.lote_entrada.deleteMany({});
    await tx.prod_ordencompra.deleteMany({});
    await tx.orden_compra.deleteMany({});
    await tx.prove_prod.deleteMany({});
    await tx.detalle_factura.deleteMany({});
    await tx.factura.deleteMany({});
    await tx.especificacion_producto.deleteMany({});
    await tx.prod_bodga.deleteMany({});
    await tx.presentacion_producto.deleteMany({});
    await tx.producto.deleteMany({});
  });

  // 9. Insertar los 100 productos distribuidos equitativamente (25 x 4 categorías)
  const products = build100Products();
  for (const p of products) {
    await prisma.producto.create({
      data: {
        prd_codigo: p.prd_codigo,
        unm_codigo: p.unm_codigo,
        cat_codigo: p.cat_codigo,
        mar_codigo: p.mar_codigo,
        prd_codigo_barra: `78610${p.prd_codigo.replace('-', '')}`,
        prd_nombre: p.prd_nombre,
        prd_desc_corta: p.prd_desc_corta,
        prd_descripcion: p.prd_descripcion,
        prd_imagen_url: p.prd_imagen_url,
        prd_badge: p.prd_badge,
        prd_precio_compra: p.prd_precio_compra,
        prd_precio_venta: p.prd_precio_venta,
        prd_precio_ven_ant: p.prd_precio_ven_ant,
        prd_paga_iva: 'S',
        prd_es_granel: p.esGranel || 'N',
        prd_es_peligroso: 'N',
        prd_stock_min: 5,
        prd_calificacion: p.prd_calificacion,
        prd_estado: 'A',
      },
    });

    await prisma.presentacion_producto.create({
      data: {
        prp_codigo: `PRP-${p.prd_codigo}`,
        prd_codigo: p.prd_codigo,
        unm_codigo: p.unm_codigo,
        prp_descripcion: `Presentación estándar (${p.unm_codigo})`,
        prp_factor_conversion: 1,
        prp_precio_venta: p.prd_precio_venta,
        prp_precio_anterior: p.prd_precio_ven_ant,
        prp_permite_fraccion: p.permiteFraccion || 'N',
        prp_venta_minima: p.ventaMinima || 1,
        prp_estado: 'A',
      },
    });

    await prisma.prod_bodga.create({
      data: {
        prd_codigo: p.prd_codigo,
        bod_codigo: 'BOD1',
        prb_existencia: p.stock,
        prb_ubicacion_pasillo: `Pasillo ${p.cat_codigo}`,
      },
    });

    await prisma.especificacion_producto.createMany({
      data: p.specs.map((s) => ({
        prd_codigo: p.prd_codigo,
        esp_etiqueta: s.label,
        esp_valor: s.value,
      })),
    });
  }

  // 10. Cupones promocionales
  const now = new Date();
  const nextYear = new Date(now.getFullYear() + 1, 11, 31);
  for (const c of [
    { cup_codigo: 'FERRO10', cup_descripcion: '10% de Descuento de Bienvenida', cup_porcentaje: 10.0, cup_monto_minimo: 0 },
    { cup_codigo: 'DESCUENTO10', cup_descripcion: '10% de Descuento Promocional', cup_porcentaje: 10.0, cup_monto_minimo: 0 },
    { cup_codigo: 'ENVIOGRATIS', cup_descripcion: '5% de Descuento + Beneficio Envío', cup_porcentaje: 5.0, cup_monto_minimo: 0 },
  ]) {
    await prisma.cupon.upsert({
      where: { cup_codigo: c.cup_codigo },
      update: {},
      create: { ...c, cup_fecha_ini: now, cup_fecha_fin: nextYear, cup_estado: 'A' },
    });
  }

  // 11. Transacciones Kardex
  await prisma.transaccion.upsert({
    where: { trn_codigo: 'ING' },
    update: {},
    create: { trn_codigo: 'ING', trn_descripcion: 'Ingreso a Bodega', trn_tipo: 'I' },
  });
  await prisma.transaccion.upsert({
    where: { trn_codigo: 'VTA' },
    update: {},
    create: { trn_codigo: 'VTA', trn_descripcion: 'Venta Web / E-Commerce', trn_tipo: 'E' },
  });

  // 11b. Proveedores, Órdenes de Compra, Lote de Entrada y Kardex inicial
  const today = new Date();
  await prisma.proveedor.upsert({
    where: { prv_ci_ruc: '1790011223001' },
    update: {},
    create: {
      prv_ci_ruc: '1790011223001',
      prv_nombre: 'Stanley & DeWalt Distribuidora S.A.',
      prv_direccion: 'Av. América N32-40, Quito',
      prv_telefono: '022554400',
      prv_correo: 'ventas@stanleyecuador.com',
      prv_contacto: 'Ing. Roberto Paz',
      prv_dias_entrega: 2,
    },
  });
  await prisma.proveedor.upsert({
    where: { prv_ci_ruc: '1790044556001' },
    update: {},
    create: {
      prv_ci_ruc: '1790044556001',
      prv_nombre: 'Pinturas y Acabados Ecuador Cía. Ltda.',
      prv_direccion: 'Parque Industrial Norte Km 8, Quito',
      prv_telefono: '022887711',
      prv_correo: 'pedidos@pinturasec.com',
      prv_contacto: 'Lic. Valeria Ortiz',
      prv_dias_entrega: 3,
    },
  });

  for (const [prd, prv] of [
    ['HER-001', '1790011223001'],
    ['HER-002', '1790011223001'],
    ['PIN-001', '1790044556001'],
  ]) {
    await prisma.prove_prod.upsert({
      where: { prd_codigo_prv_ci_ruc: { prd_codigo: prd, prv_ci_ruc: prv } },
      update: {},
      create: { prd_codigo: prd, prv_ci_ruc: prv },
    });
  }

  // Orden de Compra 101 ya recibida en Bodega (con Lote 1 y Kardex ING)
  await prisma.orden_compra.upsert({
    where: { orc_numero: 101 },
    update: {},
    create: {
      orc_numero: 101,
      prv_ci_ruc: '1790011223001',
      ple_cedula: '1710000001',
      orc_fecha_com: today,
      orc_fecha_entrega: today,
      orc_estado: 'R',
      orc_monto: 944.9,
      prod_ordencompra: {
        create: [{ prd_codigo: 'HER-001', por_cantidad: 15 }],
      },
      lote_entrada: {
        create: [
          {
            lot_numero: 1,
            bod_codigo: 'BOD1',
            prd_codigo: 'HER-001',
            lot_fecha_ingreso: today,
            lot_cantidad: 15,
            lot_costo_unit: 62.99,
            lot_saldo: 14,
          },
        ],
      },
    },
  });

  await prisma.kardex.upsert({
    where: { krd_numero: 1 },
    update: {},
    create: {
      krd_numero: 1,
      bod_codigo: 'BOD1',
      prd_codigo: 'HER-001',
      lot_numero: 1,
      unm_codigo: 'UND',
      trn_codigo: 'ING',
      krd_cantidad: 15,
      krd_costo: 62.99,
    },
  });

  // Orden de Compra 102 pendiente para demostrar recepción en bodega en vivo
  await prisma.orden_compra.upsert({
    where: { orc_numero: 102 },
    update: {},
    create: {
      orc_numero: 102,
      prv_ci_ruc: '1790044556001',
      ple_cedula: '1710000001',
      orc_fecha_com: today,
      orc_fecha_entrega: new Date(today.getTime() + 2 * 86400000),
      orc_estado: 'P',
      orc_monto: 63.0,
      prod_ordencompra: {
        create: [{ prd_codigo: 'PIN-001', por_cantidad: 20 }],
      },
    },
  });

  // 12. Pedido de muestra para Carlos Mendoza
  await prisma.factura.create({
    data: {
      fac_numero: 1001,
      suc_codigo: 'SUC-UIO1',
      cli_ci_ruc: userClient.cli_ci_ruc,
      cup_codigo: 'FERRO10',
      fac_tipo_entrega: 'DOMICILIO',
      fac_metodo_pago: 'TARJETA',
      fac_subtotal: 115.97,
      fac_descuento: 11.6,
      fac_iva: 15.66,
      fac_costo_envio: 0.0,
      fac_total: 120.03,
      fac_estado_pedido: 'ENTREGADO',
      fac_estado: 'V',
      detalle_factura: {
        create: [
          {
            prp_codigo: 'PRP-HER-001',
            dfa_cantidad: 1,
            dfa_cantidad_base: 1,
            dfa_precio_uni: 89.99,
            dfa_subtotal_linea: 89.99,
          },
          {
            prp_codigo: 'PRP-HER-004',
            dfa_cantidad: 2,
            dfa_cantidad_base: 2,
            dfa_precio_uni: 12.99,
            dfa_subtotal_linea: 25.98,
          },
        ],
      },
    },
  });

  console.log('✅ Seed completado con éxito: 100 productos (25 HERR, 25 CONS, 25 PINT, 25 JARD), proveedores, OC y Kardex.');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
