
import { supabaseClient } from "./conexion.js";

// =====================================
// VARIABLES
// =====================================

let productos = [];
let categoriasLista = [];
let carrito = [];
let editando = null;
let grafica = null;
let ultimoPedido = null;

const $ = id => document.getElementById(id);

const buscar = $("buscar");
const categoria = $("categoria");
const categoriaProducto = $("categoriaProducto");

const productosContenedor = $("productos");
const tablaInventario = $("tablaInventario");
const formProducto = $("formProducto");
const formPedido = $("formPedido");

const nombreProducto = $("nombreProducto");
const precioProducto = $("precioProducto");
const productoId = $("productoId");
const mensajeAdmin = $("mensajeAdmin");

const panelGraficas = $("panelGraficas");
const btnGraficas = $("btnGraficas");
const btnImprimir = $("btnImprimir");

// =====================================
// FUNCIONES GENERALES
// =====================================

function escapar(valor = "") {
    return String(valor).replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function formatoPrecio(valor) {
    return Number(valor || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function mostrarMensaje(elemento, mensaje, error = false) {
    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.style.color = error ? "#b42318" : "#287a43";
}

function obtenerNombreCategoria(producto) {
    const encontrada = categoriasLista.find(
        cat => String(cat.id) === String(producto.categoria_id)
    );

    return encontrada?.nombre || "Ferretería";
}

// =====================================
// CARGAR CATEGORÍAS
// =====================================

async function cargarCategorias() {
    const { data, error } = await supabaseClient
        .from("categorias")
        .select("id, nombre")
        .order("nombre");

    if (error) {
        console.error("Error al cargar categorías:", error);
        throw error;
    }

    categoriasLista = data || [];

    if (categoria) {
        categoria.innerHTML = `
            <option value="">Todas las categorías</option>
            ${categoriasLista.map(cat => `
                <option value="${escapar(cat.id)}">
                    ${escapar(cat.nombre)}
                </option>
            `).join("")}
        `;
    }

    if (categoriaProducto) {
        categoriaProducto.innerHTML = `
            <option value="">Selecciona una categoría</option>
            ${categoriasLista.map(cat => `
                <option value="${escapar(cat.id)}">
                    ${escapar(cat.nombre)}
                </option>
            `).join("")}
        `;
    }

    if ($("totalCategorias")) {
        $("totalCategorias").textContent = categoriasLista.length;
    }
}

// =====================================
// CARGAR PRODUCTOS
// =====================================

async function cargarProductos() {
    if (!productosContenedor) return;

    productosContenedor.innerHTML =
        '<p class="mensaje-carga">Cargando productos...</p>';

    const { data, error } = await supabaseClient
        .from("productos")
        .select("*")
        .order("nombre");

    if (error) {
        console.error("Error al cargar productos:", error);

        productosContenedor.innerHTML = `
            <div class="sin-productos">
                <h3>Error al cargar productos</h3>
                <p>${escapar(error.message)}</p>
            </div>
        `;

        throw error;
    }

    productos = (data || []).map(producto => ({
        ...producto,
        categorias: {
            nombre: obtenerNombreCategoria(producto)
        }
    }));

    console.log("Productos cargados:", productos);

    if ($("totalInventario")) {
        $("totalInventario").textContent = productos.length;
    }

    mostrarProductos();
    mostrarInventario();
}

// =====================================
// MOSTRAR PRODUCTOS
// =====================================

function mostrarProductos() {
    if (!productosContenedor) return;

    const texto = buscar
        ? buscar.value.trim().toLowerCase()
        : "";

    const categoriaId = categoria
        ? categoria.value
        : "";

    const filtrados = productos.filter(producto => {
        const nombre = String(producto.nombre || "").toLowerCase();

        const coincideNombre = nombre.includes(texto);

        const coincideCategoria =
            !categoriaId ||
            String(producto.categoria_id) === String(categoriaId);

        return coincideNombre && coincideCategoria;
    });

    if ($("contadorProductos")) {
        $("contadorProductos").textContent =
            `${filtrados.length} producto(s) disponibles`;
    }

    if (!filtrados.length) {
        productosContenedor.innerHTML = `
            <div class="sin-productos">
                <h3>No encontramos productos</h3>
                <p>Intenta cambiar tu búsqueda o categoría.</p>
            </div>
        `;
        return;
    }

    productosContenedor.innerHTML = filtrados.map(producto => `
        <article class="producto-card">

            <div class="producto-imagen">
                <span>🧰</span>
            </div>

            <div class="producto-info">

                <span class="producto-categoria">
                    ${escapar(obtenerNombreCategoria(producto))}
                </span>

                <h3>${escapar(producto.nombre)}</h3>

                <strong class="producto-precio">
                    $${formatoPrecio(producto.precio)} MXN
                </strong>

                <button
                    type="button"
                    class="boton boton-terracota"
                    data-agregar="${escapar(producto.id)}">
                    Agregar al carrito
                </button>

            </div>

        </article>
    `).join("");

    productosContenedor
        .querySelectorAll("[data-agregar]")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                agregarCarrito(boton.dataset.agregar);
            });
        });
}

// =====================================
// MOSTRAR INVENTARIO
// =====================================

function mostrarInventario() {
    if (!tablaInventario) return;

    if (!productos.length) {
        tablaInventario.innerHTML = `
            <tr>
                <td colspan="4">No hay productos registrados.</td>
            </tr>
        `;
        return;
    }

    tablaInventario.innerHTML = productos.map(producto => `
        <tr>

            <td>${escapar(producto.nombre)}</td>

            <td>
                ${escapar(obtenerNombreCategoria(producto))}
            </td>

            <td>
                $${formatoPrecio(producto.precio)} MXN
            </td>

            <td>

                <button
                    type="button"
                    class="boton-tabla"
                    data-editar="${escapar(producto.id)}">
                    Editar
                </button>

                <button
                    type="button"
                    class="boton-tabla eliminar"
                    data-eliminar="${escapar(producto.id)}">
                    Eliminar
                </button>

            </td>

        </tr>
    `).join("");

    tablaInventario
        .querySelectorAll("[data-editar]")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                editarProducto(boton.dataset.editar);
            });
        });

    tablaInventario
        .querySelectorAll("[data-eliminar]")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                eliminarProducto(boton.dataset.eliminar);
            });
        });
}

// =====================================
// GUARDAR PRODUCTO
// =====================================

if (formProducto) {
    formProducto.addEventListener("submit", async evento => {
        evento.preventDefault();

        const nombre = nombreProducto.value.trim();
        const precio = Number(precioProducto.value);
        const categoriaId = categoriaProducto.value;

        if (
            !nombre ||
            !categoriaId ||
            precioProducto.value.trim() === "" ||
            !Number.isFinite(precio) ||
            precio < 0
        ) {
            mostrarMensaje(
                mensajeAdmin,
                "Completa correctamente todos los campos.",
                true
            );
            return;
        }

        const registro = {
            nombre: nombre,
            precio: precio,
            categoria_id: categoriaId
        };

        const boton = $("btnGuardar");
        const estabaEditando = editando !== null;

        if (boton) {
            boton.disabled = true;
            boton.textContent = estabaEditando
                ? "Actualizando..."
                : "Guardando...";
        }

        try {
            let resultado;

            if (estabaEditando) {
                resultado = await supabaseClient
                    .from("productos")
                    .update(registro)
                    .eq("id", editando);
            } else {
                resultado = await supabaseClient
                    .from("productos")
                    .insert([registro]);
            }

            if (resultado.error) {
                throw resultado.error;
            }

            cancelarEdicion();

            mostrarMensaje(
                mensajeAdmin,
                estabaEditando
                    ? "Producto actualizado correctamente."
                    : "Producto guardado correctamente."
            );

            await cargarProductos();

        } catch (error) {
            console.error("Error al guardar producto:", error);

            mostrarMensaje(
                mensajeAdmin,
                "No se pudo guardar: " +
                (error.message || "Error desconocido."),
                true
            );

        } finally {
            if (boton) {
                boton.disabled = false;
                boton.textContent = "Guardar producto";
            }
        }
    });
}

// =====================================
// EDITAR PRODUCTO
// =====================================

function editarProducto(id) {
    const producto = productos.find(
        p => String(p.id) === String(id)
    );

    if (!producto) return;

    editando = producto.id;

    if (productoId) productoId.value = producto.id;

    nombreProducto.value = producto.nombre;
    precioProducto.value = producto.precio;

    if (categoriaProducto) {
        categoriaProducto.value = producto.categoria_id || "";
    }

    if ($("tituloFormulario")) {
        $("tituloFormulario").textContent = "Modificar producto";
    }

    if ($("btnGuardar")) {
        $("btnGuardar").textContent = "Actualizar producto";
    }

    if ($("btnCancelar")) {
        $("btnCancelar").style.display = "inline-block";
    }

    if ($("administracion")) {
        $("administracion").scrollIntoView();
    }
}

function cancelarEdicion() {
    editando = null;

    if (productoId) productoId.value = "";

    if (formProducto) formProducto.reset();

    if ($("tituloFormulario")) {
        $("tituloFormulario").textContent = "Registrar producto";
    }

    if ($("btnGuardar")) {
        $("btnGuardar").textContent = "Guardar producto";
    }

    if ($("btnCancelar")) {
        $("btnCancelar").style.display = "none";
    }
}

window.cancelarEdicion = cancelarEdicion;

// =====================================
// ELIMINAR PRODUCTO
// =====================================

async function eliminarProducto(id) {
    if (!confirm("¿Deseas eliminar este producto?")) return;

    const { error } = await supabaseClient
        .from("productos")
        .delete()
        .eq("id", id);

    if (error) {
        console.error("Error al eliminar:", error);
        alert("No se pudo eliminar: " + error.message);
        return;
    }

    carrito = carrito.filter(
        item => String(item.id) !== String(id)
    );

    mostrarCarrito();
    await cargarProductos();

    alert("Producto eliminado correctamente.");
}

// =====================================
// CARRITO: AGREGAR PRODUCTO
// =====================================

function agregarCarrito(id) {
    const producto = productos.find(
        p => String(p.id) === String(id)
    );

    if (!producto) return;

    const existente = carrito.find(
        item => String(item.id) === String(id)
    );

    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            cantidad: 1
        });
    }

    mostrarCarrito();
}

// =====================================
// CAMBIAR CANTIDAD
// =====================================

function cambiarCantidad(id, cambio) {
    const item = carrito.find(
        producto => String(producto.id) === String(id)
    );

    if (!item) return;

    item.cantidad += cambio;

    if (item.cantidad <= 0) {
        carrito = carrito.filter(
            producto => String(producto.id) !== String(id)
        );
    }

    mostrarCarrito();
}

// =====================================
// QUITAR PRODUCTO
// =====================================

function quitarProducto(id) {
    carrito = carrito.filter(
        item => String(item.id) !== String(id)
    );

    mostrarCarrito();
}

// =====================================
// MOSTRAR CARRITO
// =====================================

function mostrarCarrito() {
    const lista = $("listaCarrito");

    if (!lista) return;

    const cantidadTotal = carrito.reduce(
        (suma, item) => suma + item.cantidad,
        0
    );

    const subtotal = carrito.reduce(
        (suma, item) => suma + item.precio * item.cantidad,
        0
    );

    if ($("cantidadCarrito")) {
        $("cantidadCarrito").textContent = cantidadTotal;
    }

    if ($("cantidadCarritoDetalle")) {
        $("cantidadCarritoDetalle").textContent =
            `${cantidadTotal} producto(s)`;
    }

    if ($("subtotal")) {
        $("subtotal").textContent = formatoPrecio(subtotal);
    }

    if ($("total")) {
        $("total").textContent = formatoPrecio(subtotal);
    }

    if (!carrito.length) {
        lista.innerHTML = `
            <div class="carrito-vacio">
                <h3>Tu carrito está vacío</h3>
                <p>Agrega productos desde nuestro catálogo.</p>
                <a href="#catalogo" class="boton boton-verde">
                    Ver productos
                </a>
            </div>
        `;
        return;
    }

    lista.innerHTML = carrito.map(item => `
        <div class="item-carrito">

            <div class="item-carrito-info">
                <h4>${escapar(item.nombre)}</h4>
                <p>$${formatoPrecio(item.precio)} MXN por unidad</p>
            </div>

            <div class="cantidad-controles">

                <button
                    type="button"
                    data-restar="${escapar(item.id)}">
                    −
                </button>

                <span>${item.cantidad}</span>

                <button
                    type="button"
                    data-sumar="${escapar(item.id)}">
                    +
                </button>

            </div>

            <strong>
                $${formatoPrecio(item.precio * item.cantidad)} MXN
            </strong>

            <button
                type="button"
                class="boton-tabla eliminar"
                data-quitar="${escapar(item.id)}">
                Eliminar
            </button>

        </div>
    `).join("");

    lista.querySelectorAll("[data-sumar]").forEach(boton => {
        boton.addEventListener("click", () => {
            cambiarCantidad(boton.dataset.sumar, 1);
        });
    });

    lista.querySelectorAll("[data-restar]").forEach(boton => {
        boton.addEventListener("click", () => {
            cambiarCantidad(boton.dataset.restar, -1);
        });
    });

    lista.querySelectorAll("[data-quitar]").forEach(boton => {
        boton.addEventListener("click", () => {
            quitarProducto(boton.dataset.quitar);
        });
    });
}

// =====================================
// VACIAR CARRITO
// =====================================

function vaciarCarrito() {
    if (!carrito.length) return;

    if (!confirm("¿Deseas vaciar todo el carrito?")) return;

    carrito = [];
    mostrarCarrito();
}

window.vaciarCarrito = vaciarCarrito;

// =====================================
// GENERAR TICKET DE COMPRA
// =====================================

function imprimirTicket(ventana = null) {
    if (!ultimoPedido) {
        alert("Primero debes registrar una compra.");
        return;
    }

    const pedido = ultimoPedido;

    const ticket = ventana || window.open(
        "",
        "_blank",
        "width=800,height=700"
    );

    if (!ticket) {
        alert(
            "El navegador bloqueó la ventana del ticket. " +
            "Permite las ventanas emergentes e intenta nuevamente."
        );
        return;
    }

    const filas = pedido.productos.map(item => `
        <tr>
            <td>${escapar(item.nombre)}</td>
            <td>${item.cantidad}</td>
            <td>$${formatoPrecio(item.precio)}</td>
            <td>$${formatoPrecio(item.importe)}</td>
        </tr>
    `).join("");

    ticket.document.open();

    ticket.document.write(`
        <!DOCTYPE html>
        <html lang="es">

        <head>
            <meta charset="UTF-8">

            <meta name="viewport"
                content="width=device-width, initial-scale=1.0">

            <title>Ticket CASA CAMPOS</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: Arial, sans-serif;
                    color: #222;
                    max-width: 750px;
                    margin: 30px auto;
                    padding: 25px;
                }

                header {
                    text-align: center;
                    border-bottom: 2px solid #315d42;
                    padding-bottom: 15px;
                }

                h1 {
                    color: #315d42;
                    margin-bottom: 5px;
                    font-size: 30px;
                }

                h2 {
                    margin-top: 25px;
                    color: #315d42;
                }

                .datos {
                    margin-top: 20px;
                    line-height: 2;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                }

                th, td {
                    border-bottom: 1px solid #ddd;
                    padding: 12px 8px;
                    text-align: left;
                }

                th {
                    background: #315d42;
                    color: white;
                }

                .total {
                    text-align: right;
                    font-size: 22px;
                    font-weight: bold;
                    margin-top: 25px;
                    color: #315d42;
                }

                footer {
                    text-align: center;
                    margin-top: 40px;
                    border-top: 1px solid #ddd;
                    padding-top: 20px;
                }

                .botones {
                    display: flex;
                    justify-content: center;
                    gap: 10px;
                    margin: 20px 0;
                }

                .botones button {
                    padding: 10px 20px;
                    border: none;
                    border-radius: 5px;
                    cursor: pointer;
                }

                @media print {
                    body {
                        margin: 0;
                        padding: 15px;
                    }

                    .botones {
                        display: none;
                    }
                }
            </style>
        </head>

        <body>

            <header>
                <h1>CASA CAMPOS</h1>
                <p>Ferretería y Materiales</p>
                <h2>COMPROBANTE DE COMPRA</h2>
            </header>

            <section class="datos">

                <strong>Folio:</strong>
                ${escapar(pedido.folio)}
                <br>

                <strong>Fecha:</strong>
                ${escapar(pedido.fecha)}
                <br>

                <strong>Cliente:</strong>
                ${escapar(pedido.nombre)}
                <br>

                <strong>Dirección:</strong>
                ${escapar(pedido.direccion)}
                <br>

                <strong>Teléfono:</strong>
                ${escapar(pedido.telefono)}

            </section>

            <h2>Productos comprados</h2>

            <table>

                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Precio</th>
                        <th>Importe</th>
                    </tr>
                </thead>

                <tbody>
                    ${filas}
                </tbody>

            </table>

            <div class="total">
                TOTAL: $${formatoPrecio(pedido.total)} MXN
            </div>

            <footer>
                <h3>¡Gracias por tu compra!</h3>
                <p>CASA CAMPOS - Ferretería y Materiales</p>
            </footer>

            <div class="botones">
                <button onclick="window.print()">
                    Imprimir ticket
                </button>

                <button onclick="window.close()">
                    Cerrar
                </button>
            </div>

        </body>
        </html>
    `);

    ticket.document.close();
}

window.imprimirTicket = imprimirTicket;

// =====================================
// REGISTRAR PEDIDO
// =====================================

if (formPedido) {
    formPedido.addEventListener("submit", async evento => {
        evento.preventDefault();

        if (!carrito.length) {
            alert("Agrega productos antes de confirmar tu pedido.");
            return;
        }

        const nombreInput = $("nombre");
        const direccionInput = $("direccion");
        const telefonoInput = $("telefono");

        if (!nombreInput || !direccionInput || !telefonoInput) {
            alert("No se encontraron los campos del comprador en el HTML.");
            return;
        }

        const nombre = nombreInput.value.trim();
        const direccion = direccionInput.value.trim();
        const telefono = telefonoInput.value.trim();

        if (
            !nombre ||
            !direccion ||
            !/^[0-9]{10}$/.test(telefono)
        ) {
            alert(
                "Completa correctamente los datos del comprador. " +
                "El teléfono debe contener 10 dígitos."
            );
            return;
        }

        const productosComprados = carrito.map(item => ({
            id: item.id,
            nombre: item.nombre,
            precio: Number(item.precio),
            cantidad: Number(item.cantidad),
            importe: Number(item.precio) * Number(item.cantidad)
        }));

        const total = productosComprados.reduce(
            (suma, item) => suma + item.importe,
            0
        );

        // Se envían ambas propiedades para mantener
        // compatibilidad con la lectura del JSON en SQL.
        const items = productosComprados.map(item => ({
            id: item.id,
            producto_id: item.id,
            cantidad: item.cantidad
        }));

        const boton = formPedido.querySelector('[type="submit"]');

        const ventanaTicket = window.open(
            "",
            "_blank",
            "width=800,height=700"
        );

        if (boton) {
            boton.disabled = true;
            boton.textContent = "Registrando pedido...";
        }

        try {
            const { data, error } = await supabaseClient.rpc(
                "crear_pedido",
                {
                    p_nombre: nombre,
                    p_direccion: direccion,
                    p_telefono: telefono,
                    p_items: items
                }
            );

            if (error) throw error;

            // La función SQL puede devolver un objeto
            // o un resultado envuelto en un arreglo.
            const respuesta = Array.isArray(data)
                ? data[0]
                : data;

            ultimoPedido = {
                folio:
                    respuesta?.pedidoId ||
                    respuesta?.pedido_id ||
                    respuesta?.id ||
                    Date.now(),

                nombre,
                direccion,
                telefono,
                productos: productosComprados,
                total,
                fecha: new Date().toLocaleString("es-MX")
            };

            alert("¡Pedido registrado correctamente!");

            carrito = [];
            mostrarCarrito();
            formPedido.reset();

            imprimirTicket(ventanaTicket);

        } catch (error) {
            console.error("Error al registrar pedido:", error);

            if (ventanaTicket && !ventanaTicket.closed) {
                ventanaTicket.close();
            }

            alert(
                "No se pudo registrar el pedido: " +
                (error.message || "Error de conexión.")
            );

        } finally {
            if (boton) {
                boton.disabled = false;
                boton.textContent = "Confirmar pedido";
            }
        }
    });
}

// =====================================
// GRÁFICAS
// =====================================

function mostrarGrafica() {
    if (!panelGraficas || !window.Chart) {
        alert("No se pudo cargar la librería de gráficas.");
        return;
    }

    panelGraficas.hidden = false;

    const canvas = $("graficaCategorias");

    if (!canvas) return;

    const conteos = categoriasLista.map(cat => ({
        nombre: cat.nombre,

        cantidad: productos.filter(
            p => String(p.categoria_id) === String(cat.id)
        ).length
    }));

    if (grafica) {
        grafica.destroy();
    }

    grafica = new Chart(canvas, {
        type: "bar",

        data: {
            labels: conteos.map(item => item.nombre),

            datasets: [{
                label: "Productos registrados",
                data: conteos.map(item => item.cantidad)
            }]
        },

        options: {
            responsive: true,
            animation: false,

            scales: {
                y: {
                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

if (btnGraficas) {
    btnGraficas.addEventListener("click", () => {
        if (panelGraficas.hidden) {
            mostrarGrafica();
            btnGraficas.textContent = "Ocultar gráficas";
        } else {
            panelGraficas.hidden = true;
            btnGraficas.textContent = "Ver gráficas";
        }
    });
}

// =====================================
// IMPRIMIR INVENTARIO
// =====================================

if (btnImprimir) {
    btnImprimir.addEventListener("click", () => {
        window.print();
    });
}

// =====================================
// BUSCADOR Y FILTROS
// =====================================

if (buscar) {
    buscar.addEventListener("input", mostrarProductos);
}

if (categoria) {
    categoria.addEventListener("change", mostrarProductos);
}

// =====================================
// INICIAR SISTEMA
// =====================================

async function iniciar() {
    try {
        await cargarCategorias();
        await cargarProductos();

        mostrarCarrito();

        console.log(
            "CASA CAMPOS: sistema iniciado correctamente."
        );

    } catch (error) {
        console.error("Error al iniciar el sistema:", error);

        if (productosContenedor) {
            productosContenedor.innerHTML = `
                <div class="sin-productos">
                    <h3>No se pudieron cargar los datos</h3>

                    <p>
                        ${escapar(
                            error.message ||
                            "Error de conexión con Supabase."
                        )}
                    </p>
                </div>
            `;
        }
    }
}

iniciar();
