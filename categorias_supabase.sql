-- Tablas principales
CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    precio NUMERIC(10, 2) NOT NULL DEFAULT 0,
    categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS pedidos (
    id SERIAL PRIMARY KEY,
    nombre_cliente VARCHAR(100) NOT NULL,
    direccion VARCHAR(200) NOT NULL,
    telefono VARCHAR(10) NOT NULL,
    total NUMERIC(10, 2) NOT NULL,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id INTEGER REFERENCES productos(id),
    cantidad INTEGER NOT NULL
);

-- Habilitar RLS y Políticas de acceso público
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE detalle_pedidos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso publico categorias" ON categorias;
CREATE POLICY "Acceso publico categorias" ON categorias FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acceso publico productos" ON productos;
CREATE POLICY "Acceso publico productos" ON productos FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acceso publico pedidos" ON pedidos;
CREATE POLICY "Acceso publico pedidos" ON pedidos FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acceso publico detalle_pedidos" ON detalle_pedidos;
CREATE POLICY "Acceso publico detalle_pedidos" ON detalle_pedidos FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Insertar categorías iniciales
INSERT INTO categorias (nombre) VALUES
('Herramientas Manuales'),
('Herramientas Eléctricas'),
('Materiales y Construcción'),
('Tornillería y Fijación'),
('Plomería'),
('Iluminación y Electricidad'),
('Pinturas'),
('Jardinería')
ON CONFLICT (nombre) DO NOTHING;

-- Función RPC para procesar el carrito de compras
CREATE OR REPLACE FUNCTION crear_pedido(
    p_nombre TEXT,
    p_direccion TEXT,
    p_telefono TEXT,
    p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_pedido_id INT;
    v_item JSONB;
    v_producto_id INT;
    v_cantidad INT;
    v_precio NUMERIC;
    v_total NUMERIC := 0;
BEGIN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_producto_id := (v_item->>'id')::INT;
        v_cantidad := (v_item->>'cantidad')::INT;
        
        SELECT precio INTO v_precio FROM productos WHERE id = v_producto_id;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Producto con ID % no encontrado', v_producto_id;
        END IF;
        
        v_total := v_total + (v_precio * v_cantidad);
    END LOOP;

    INSERT INTO pedidos (nombre_cliente, direccion, telefono, total)
    VALUES (p_nombre, p_direccion, p_telefono, v_total)
    RETURNING id INTO v_pedido_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_producto_id := (v_item->>'id')::INT;
        v_cantidad := (v_item->>'cantidad')::INT;
        
        INSERT INTO detalle_pedidos (pedido_id, producto_id, cantidad)
        VALUES (v_pedido_id, v_producto_id, v_cantidad);
    END LOOP;

    RETURN jsonb_build_object('pedidoId', v_pedido_id, 'total', v_total);
END;
$$;