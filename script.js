
import { supabaseClient } from "./conexion.js";

// =====================================
// VARIABLES
// =====================================

let productos = [];
let categoriasLista = [];
let carrito = [];
let editando = null;
let grafica = null;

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
// CARGAR PRODUCTOS DESDE SUPABASE
// =====================================

async function cargarProductos() {
    productosContenedor.innerHTML =
        '<p class="mensaje-carga">Cargando productos...</p>';

    const { data, error } = await supabaseClient
        .from("productos")
        .select("*");

    if (error) {
        console.error("Error al consultar productos:", error);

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
// MOSTRAR PRODUCTOS EN EL CATÁLOGO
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
                <p>
                    No hay productos registrados o no coinciden
                    con tu búsqueda.
                </p>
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
                <td colspan="4">
                    No hay productos registrados.
                </td>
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
            nombre,
            precio,
            categoria_id: categoriaId
        };

        const boton = $("btnGuardar");

        boton.disabled = true;
        boton.textContent = "Guardando...";

        try {
            let resultado;

            if (editando !== null) {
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
                "Producto guardado correctamente."
            );

            await cargarProductos();

        } catch (error) {
            console.error("Error al guardar:", error);

            mostrarMensaje(
                mensajeAdmin,
                "No se pudo guardar: " + error.message,
                true
            );

        } finally {
            boton.disabled = false;
            boton.textContent = editando !== null
                ? "Actualizar producto"
                : "Guardar producto";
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

    productoId.value = producto.id;
    nombreProducto.value = producto.nombre;
    precioProducto.value = producto.precio;
    categoriaProducto.value = producto.categoria_id || "";

    $("tituloFormulario").textContent = "Modificar producto";
    $("btnGuardar").textContent = "Actualizar producto";
    $("btnCancelar").style.display = "inline-block";

    $("administracion").scrollIntoView();
}

function cancelarEdicion() {
    editando = null;

    if (productoId) productoId.value = "";

    if (formProducto) formProducto.reset();

    $("tituloFormulario").textContent = "Registrar producto";
    $("btnGuardar").textContent = "Guardar producto";
    $("btnCancelar").style.display = "none";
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
// AGREGAR AL CARRITO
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
// QUITAR PRODUCTO DEL CARRITO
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

    $("cantidadCarrito").textContent = cantidadTotal;

    $("cantidadCarritoDetalle").textContent =
        `${cantidadTotal} producto(s)`;

    $("subtotal").textContent = formatoPrecio(subtotal);
    $("total").textContent = formatoPrecio(subtotal);

    if (!carrito.length) {
        lista.innerHTML = `
            <div class="carrito-vacio">
                <h3>Tu carrito está vacío</h3>

                <p>
                    Agrega productos desde nuestro catálogo.
                </p>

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

                <p>
                    $${formatoPrecio(item.precio)} MXN por unidad
                </p>

            </div>

            <div class="cantidad-controles">

                <button
                    type="button"
                    data-restar="${escapar(item.id)}"
                    aria-label="Disminuir cantidad">
                    −
                </button>

                <span>${item.cantidad}</span>

                <button
                    type="button"
                    data-sumar="${escapar(item.id)}"
                    aria-label="Aumentar cantidad">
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
// REGISTRAR PEDIDO
// =====================================

if (formPedido) {
    formPedido.addEventListener("submit", async evento => {
        evento.preventDefault();

        if (!carrito.length) {
            alert("Agrega productos antes de confirmar tu pedido.");
            return;
        }

        const nombre = $("nombre").value.trim();
        const direccion = $("direccion").value.trim();
        const telefono = $("telefono").value.trim();

        if (!/^[0-9]{10}$/.test(telefono)) {
            alert("El teléfono debe contener exactamente 10 dígitos.");
            return;
        }

        const items = carrito.map(item => ({
            id: item.id,
            cantidad: item.cantidad
        }));

        const boton = formPedido.querySelector('[type="submit"]');

        boton.disabled = true;
        boton.textContent = "Registrando pedido...";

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

            alert(
                "Pedido registrado correctamente.\n" +
                "Respuesta: " + JSON.stringify(data)
            );

            formPedido.reset();

            carrito = [];

            mostrarCarrito();

        } catch (error) {
            console.error("Error al registrar pedido:", error);

            alert(
                "No se pudo registrar el pedido: " +
                (error.message || "Error de conexión.")
            );

        } finally {
            boton.disabled = false;
            boton.textContent = "Confirmar pedido";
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

    const conteos = categoriasLista.map(cat => ({
        nombre: cat.nombre,
        cantidad: productos.filter(
            p => String(p.categoria_id) === String(cat.id)
        ).length
    }));

    if (grafica) {
        grafica.destroy();
    }

    grafica = new Chart($("graficaCategorias"), {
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

        console.log("CASA CAMPOS: sistema iniciado correctamente.");

    } catch (error) {
        console.error("Error al iniciar el sistema:", error);

        if (productosContenedor) {
            productosContenedor.innerHTML = `
                <div class="sin-productos">
                    <h3>No se pudieron cargar los datos</h3>
                    <p>${escapar(error.message || "Error de conexión con Supabase.")}</p>
                </div>
            `;
        }
    }
}

iniciar();
