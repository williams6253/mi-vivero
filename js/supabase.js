// Catálogo de la tienda: categorías > familias > plantas con sus tamaños y precios.
let catalog = [];
let categories = [];
let tipos = [];
let catalogError = null;
const TAMANOS = ['Pequeño', 'Mediano', 'Grande'];

// Imágenes locales del catálogo de orquídeas, resueltas por nombre.
const ORQUIDEAS_LOCALES = [
  { aliases: ['cattleya chilin pata 251', 'cattleya chilin pata', 'catleya chilin pata 251', 'catleya chilin pata'], file: 'img/catalogo_orquideas/Cattleya_Chilin_pata_251/Cattleya_Chilin_pata_251.png' },
  { aliases: ['cattleya karajia hibrida 398', 'cattleya karajia hibrida', 'catleya karajia hibrida 398', 'catleya karajia hibrida'], file: 'img/catalogo_orquideas/Cattleya_Karajia_Hibrida_398/Cattleya_Karajia_Hibrida_398.png' },
  { aliases: ['cattleya potinara huancas 289', 'cattleya potinara huancas', 'catleya potinara huancas 289', 'catleya potinara huancas'], file: 'img/catalogo_orquideas/Cattleya_Potinara_Huancas_289/Cattleya_Potinara_Huancas_289.png' },
  { aliases: ['cattleya sachapuyo 282', 'cattleya sachapuyo', 'catleya sachapuyo 282', 'catleya sachapuyo'], file: 'img/catalogo_orquideas/Cattleya_Sachapuyo_282/Cattleya_Sachapuyo_282.png' },
  { aliases: ['cattleya sueno de zoe 319', 'cattleya sueno de zoe', 'catleya sueno de zoe 319', 'catleya sueno de zoe'], file: 'img/catalogo_orquideas/Cattleya_Sueno_de_Zoe_319/Cattleya_Sueno_de_Zoe_319.png' }
];

const normalizarNombreProducto = valor => String(valor || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

function imagenLocalOrquidea(nombre) {
  const normalizado = normalizarNombreProducto(nombre);
  return ORQUIDEAS_LOCALES.find(({ aliases }) => aliases.some(alias => {
    const clave = normalizarNombreProducto(alias);
    return normalizado === clave || normalizado.includes(clave) || clave.includes(normalizado);
  }))?.file || '';
}

async function loadCatalog() {
  if (typeof db === 'undefined' || !db) { catalogError = new Error('Supabase no configurado'); return; }
  try {
    const [c, t, v, p] = await Promise.all([
      db.from('categorias').select('id,nombre,descripcion,imagen_url').order('nombre'),
      db.from('tipos').select('id,nombre,categoria_id,imagen_url').order('nombre'),
      db.from('variedades').select('*').eq('visible', true).order('nombre'),
      db.from('presentaciones').select('*').order('orden')
    ]);
    const err = c.error || t.error || v.error || p.error;
    if (err) throw err;
    categories = c.data.map(x => ({ ...x, icon: '🌿' }));
    tipos = t.data;
    catalog = v.data.map(x => {
      const tp = t.data.find(y => y.id === x.tipo_id) || {}, ct = c.data.find(y => y.id === tp.categoria_id) || {};
      const tamanos = TAMANOS.map(n => {
        const r = p.data.find(y => y.variedad_id === x.id && y.tamano === n);
        return r ? { id: r.id, tamano: n, precio: r.precio == null ? null : Number(r.precio), stock: r.stock == null ? null : r.stock, detalle: r.detalle || '' } : null;
      }).filter(Boolean);
      const precios = tamanos.filter(s => s.precio != null).map(s => s.precio);
      const imagenLocal = String(x.imagen_url || '').includes('admin-upload=') ? '' : imagenLocalOrquidea(x.nombre);
      let fotosGuardadas = x.fotos;
      if (typeof fotosGuardadas === 'string') { try { fotosGuardadas = JSON.parse(fotosGuardadas); } catch { fotosGuardadas = []; } }
      const fotos = [...new Set([imagenLocal, x.imagen_url, ...(Array.isArray(fotosGuardadas) ? fotosGuardadas : [])].filter(Boolean))];
      return {
        id: x.id, nombre: x.nombre, descripcion: x.descripcion || '', descripcion_larga: x.descripcion_larga || '', imagen_url: fotos[0] || '',
        fotos,
        tipo: tp.nombre || '', tipo_id: x.tipo_id, categoria_id: tp.categoria_id, categoria: ct.nombre || '',
        riego: x.riego || '', luz: x.luz || '', altura: x.altura || '', dificultad: x.dificultad || '',
        destacado: !!x.destacado, etiqueta: x.destacado ? 'Más vendido' : '',
        tamanos, precio: precios.length ? Math.min(...precios) : 0,
        stock: tamanos.filter(s => s.precio != null && s.stock !== 0).length
      };
    });
  } catch (error) { catalogError = error; console.error('No se pudo cargar el catálogo', error); }
}
// El número de WhatsApp sale solo de config.js
document.querySelector('.whatsapp-float')?.setAttribute('href', `https://wa.me/${WHATSAPP}`);
