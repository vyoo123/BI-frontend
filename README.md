Comandos para adicionar índices no banco de dados:

USE vyoo_dev;

-- Índices para a tabela orders
CREATE INDEX idx_orders_dates ON orders(created_at, status, operation_id);
CREATE INDEX idx_orders_operation_status ON orders(operation_id, status, created_at);
CREATE INDEX idx_orders_cash_desk ON orders(cash_desk_id, operation_id);

-- Índices para cash_desks
CREATE INDEX idx_cash_desks_user ON cash_desks(user_id, operation_id, opened_at);
CREATE INDEX idx_cash_desks_operation ON cash_desks(operation_id, opened_at);

-- Índices para order_items
CREATE INDEX idx_order_items_lookup ON order_items(operation_id, order_id, product_id);

-- Índices para pax_operations
CREATE INDEX idx_pax_dates ON pax_operations(created_at, operation_id);

-- Índices para user_permissions
CREATE INDEX idx_user_permissions_lookup ON user_permissions(user_id, permission_id);

-- Índices para user_operation_access
CREATE INDEX idx_user_operation_access ON user_operation_access(user_id, operation_id);

-- Verificar índices criados
SHOW INDEX FROM orders;
SHOW INDEX FROM cash_desks;

Adicionar cache no banco com redis:

const redis = require('redis');

// Configurar Redis
const redisClient = redis.createClient({
  host: 'localhost',
  port: 6379
});

redisClient.on('error', (err) => console.log('Redis Error:', err));
redisClient.on('connect', () => console.log('✅ Redis conectado'));

// Conectar
(async () => {
  await redisClient.connect();
})();

// Middleware de cache
const cacheMiddleware = (duration) => async (req, res, next) => {
  const key = `cache:${req.originalUrl}`;
  
  try {
    const cachedData = await redisClient.get(key);
    
    if (cachedData) {
      console.log('✅ Cache hit:', key);
      return res.json(JSON.parse(cachedData));
    }
    
    // Sobrescrever res.json para cachear
    const originalJson = res.json.bind(res);
    res.json = (data) => {
      redisClient.setEx(key, duration, JSON.stringify(data));
      return originalJson(data);
    };
    
    next();
  } catch (error) {
    console.error('Erro no cache:', error);
    next();
  }
};

// Usar cache nos endpoints (adicione antes do handler):
app.get('/api/dashboard', authenticate, cacheMiddleware(60), async (req, res) => {
  // ... código existente
});