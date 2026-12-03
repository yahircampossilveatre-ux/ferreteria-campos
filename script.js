import { supabaseClient } from "./conexion.js";

let productos = [];
let categoriasLista = [];
let carrito = [];
let editando = null;
let grafica = null;

const buscar = document.getElementById("buscar");
const categoria = document.getElementById("categoria");
const categoriaProducto = document.getElementById("categoriaProducto");
const productosContenedor = document.getElementById("productos");
const tablaInventario = document.getElementById("tablaInventario");
const formProducto = document.getElementById("formProducto");
const formCategoria = document.getElementById("formCategoria");
const formPedido = document.getElementById("formPedido");

const nombreProducto = document.getElementById("nombreProducto");
const precioProducto = document.getElementById("precioProducto");
const productoId = document.getElementById("productoId");
const mensajeAdmin = document.getElementById("mensajeAdmin");
const mensajeCategoria = document.getElementById("mensajeCategoria");

const tarjetasCategorias = document.getElementById("tarjetasCategorias");
const panelGraficas = document.getElementById("panelGraficas");
const btnGraficas = document.getElementById("btnGraficas");
const btnImprimir = document.getElementById("btnImprimir");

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

// CARGAR CATEGORÍAS
async function cargarCategorias() {
    const { data, error } = await supabaseClient
        .from("categorias")
        .select("id, nombre")
        .order("nombre");

    if (error) {
        console.error("Error al cargar categorías:", error);
        categoria.innerHTML =
            '<option value="">Error al cargar categorías</option>';
        categoriaProducto.innerHTML =
            '<option value="">No se pudieron cargar</option>';
        tarjetasCategorias.innerHTML =
            "<p>No se pudieron cargar las categorías.</p>";
        throw error;
    }

    categoriasLista = data || [];

    categoria.innerHTML = `
        <option value="">Todas las categorías</option>
        ${categoriasLista.map(cat => `
            <option value="${cat.id}">${escapar(cat.nombre)}</option>
        `).join("")}
    `;

    categoriaProducto.innerHTML = `
        <option value="">Selecciona una categoría</option>
        ${categoriasLista.map(cat => `
            <option value="${cat.id}">${escapar(cat.nombre)}</option>
        `).join("")}
    `;

    document.getElementById("totalCategorias").textContent =
        categoriasLista.length;

    mostrarTarjetasCategorias();
}

// ICONOS DE CATEGORÍAS
function iconoCategoria(nombre) {
    const texto = (nombre || "").toLowerCase();

    if (texto.includes("manual") || texto.includes("herramienta"))
        return "🔨";

    if (texto.includes("eléctr") || texto.includes("electric") ||
        texto.includes("ilumin"))
        return "⚡";

    if (texto.includes("torn") || texto.includes("fijación"))
        return "🔩";

    if (texto.includes("cement") || texto.includes("construcción") ||
        texto.includes("material"))
        return "🧱";

    if (texto.includes("pint"))
        return "🎨";

    if (texto.includes("plomer"))
        return "🚰";

    if (texto.includes("jard"))
        return "🌱";

    return "🧰";
}

// MOSTRAR TARJETAS
function mostrarTarjetasCategorias() {
    if (!categoriasLista.length) {
        tarjetasCategorias.innerHTML =
            "<p>Aún no hay categorías registradas.</p>";
        return;
    }

    tarjetasCategorias.innerHTML = categoriasLista.map(cat => `
        <button type="button"
            class="categoria-card"
            data-categoria="${cat.id}">
            <span>${iconoCategoria(cat.nombre)}</span>
            <h3>${escapar(cat.nombre)}</h3>
        </button>
    `).join("");

    tarjetasCategorias.querySelectorAll(".categoria-card")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                categoria.value = boton.dataset.categoria;
                mostrarProductos();
            });
        });
}

// REGISTRAR CATEGORÍA
formCategoria.addEventListener("submit", async evento => {
    evento.preventDefault();

    const nombre = document.getElementById("nombreCategoria")
        .value.trim();

    if (!nombre) return;

    const { error } = await supabaseClient
        .from("categorias")
        .insert([{ nombre }]);

    if (error) {
        console.error(error);

        mostrarMensaje(
            mensajeCategoria,
            error.code === "23505"
                ? "Esa categoría ya existe."
                : "No se pudo guardar. Revisa los permisos.",
            true
        );
        return;
    }

    formCategoria.reset();

    mostrarMensaje(
        mensajeCategoria,
        "Categoría registrada correctamente."
    );

    await cargarCategorias();
});

// CARGAR PRODUCTOS
async function cargarProductos() {
    const { data, error } = await supabaseClient
        .from("productos")
        .select("id, nombre, precio, categoria_id, categorias(nombre)")
        .order("nombre");

    if (error) {
        console.error("Error al cargar productos:", error);
        productosContenedor.innerHTML =
            "<p>No se pudieron cargar los productos.</p>";
        throw error;
    }

    productos = data || [];

    document.getElementById("totalInventario").textContent =
        productos.length;

    mostrarProductos();
    mostrarInventario();
}

// MOSTRAR PRODUCTOS
function mostrarProductos() {
    const texto = buscar.value.trim().toLowerCase();
    const categoriaId = categoria.value;

    const filtrados = productos.filter(producto => {
        const coincideTexto =
            producto.nombre.toLowerCase().includes(texto);

        const coincideCategoria =
            !categoriaId ||
            String(producto.categoria_id) === String(categoriaId);

        return coincideTexto && coincideCategoria;
    });

    document.getElementById("contadorProductos").textContent =
        `${filtrados.length} producto(s) encontrado(s)`;

    if (!filtrados.length) {
        productosContenedor.innerHTML =
            '<p class="mensaje-carga">No hay productos para mostrar.</p>';
        return;
    }

    productosContenedor.innerHTML = filtrados.map(producto => `
        <article class="producto-card">
            <div class="producto-info">
                <h3>${escapar(producto.nombre)}</h3>
                <p>${escapar(producto.categorias?.nombre || "Sin categoría")}</p>
                <strong>$${formatoPrecio(producto.precio)} MXN</strong>
            </div>

            <button type="button"
                class="boton boton-terracota"
                data-agregar="${producto.id}">
                Agregar al carrito
            </button>
        </article>
    `).join("");

    productosContenedor.querySelectorAll("[data-agregar]")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                agregarCarrito(Number(boton.dataset.agregar));
            });
        });
}

// MOSTRAR INVENTARIO
function mostrarInventario() {
    if (!productos.length) {
        tablaInventario.innerHTML =
            '<tr><td colspan="4">No hay productos registrados.</td></tr>';
        return;
    }

    tablaInventario.innerHTML = productos.map(producto => `
        <tr>
            <td>${escapar(producto.nombre)}</td>
            <td>${escapar(producto.categorias?.nombre || "Sin categoría")}</td>
            <td>$${formatoPrecio(producto.precio)}</td>
            <td>
                <button type="button"
                    class="boton-tabla"
                    data-editar="${producto.id}">
                    Editar
                </button>

                <button type="button"
                    class="boton-tabla eliminar"
                    data-eliminar="${producto.id}">
                    Eliminar
                </button>
            </td>
        </tr>
    `).join("");

    tablaInventario.querySelectorAll("[data-editar]")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                editarProducto(Number(boton.dataset.editar));
            });
        });

    tablaInventario.querySelectorAll("[data-eliminar]")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                eliminarProducto(Number(boton.dataset.eliminar));
            });
        });
}

// GUARDAR O ACTUALIZAR PRODUCTO
formProducto.addEventListener("submit", async evento => {
    evento.preventDefault();

    const nombre = nombreProducto.value.trim();
    const precio = Number(precioProducto.value);
    const categoriaId = Number(categoriaProducto.value);

    if (!nombre || !categoriaId ||
        !Number.isFinite(precio) || precio < 0) {
        mostrarMensaje(
            mensajeAdmin,
            "Completa todos los campos correctamente.",
            true
        );
        return;
    }

    const registro = {
        nombre,
        precio,
        categoria_id: categoriaId
    };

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
        console.error(resultado.error);
        mostrarMensaje(
            mensajeAdmin,
            "No se pudo guardar el producto. Revisa los permisos.",
            true
        );
        return;
    }

    formProducto.reset();
    cancelarEdicion();

    mostrarMensaje(
        mensajeAdmin,
        "Producto guardado correctamente."
    );

    await cargarProductos();
});

// EDITAR PRODUCTO
function editarProducto(id) {
    const producto = productos.find(p => p.id === id);

    if (!producto) return;

    editando = id;
    productoId.value = id;
    nombreProducto.value = producto.nombre;
    precioProducto.value = producto.precio;
    categoriaProducto.value = producto.categoria_id || "";

    document.getElementById("tituloFormulario").textContent =
        "Modificar producto";

    document.getElementById("btnGuardar").textContent =
        "Actualizar producto";

    document.getElementById("btnCancelar").style.display =
        "inline-block";

    document.getElementById("administracion")
        .scrollIntoView({ behavior: "smooth" });
}

// ELIMINAR PRODUCTO
async function eliminarProducto(id) {
    if (!confirm("¿Seguro que deseas eliminar este producto?"))
        return;

    const { error } = await supabaseClient
        .from("productos")
        .delete()
        .eq("id", id);

    if (error) {
        console.error(error);
        alert("No se pudo eliminar el producto. Revisa los permisos.");
        return;
    }

    await cargarProductos();
}

// CANCELAR EDICIÓN
function cancelarEdicion() {
    editando = null;
    productoId.value = "";
    formProducto.reset();

    document.getElementById("tituloFormulario").textContent =
        "Registrar nuevo producto";

    document.getElementById("btnGuardar").textContent =
        "Guardar producto";

    document.getElementById("btnCancelar").style.display =
        "none";
}

window.cancelarEdicion = cancelarEdicion;

// AGREGAR AL CARRITO
function agregarCarrito(id) {
    const producto = productos.find(p => p.id === id);

    if (!producto) return;

    const existente = carrito.find(item => item.id === id);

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

// MOSTRAR CARRITO
function mostrarCarrito() {
    const lista = document.getElementById("listaCarrito");

    if (!carrito.length) {
        lista.innerHTML =
            '<p class="carrito-vacio">Tu carrito está vacío.</p>';
    } else {
        lista.innerHTML = carrito.map(item => `
            <div class="item-carrito">
                <span>${escapar(item.nombre)} × ${item.cantidad}</span>

                <strong>
                    $${formatoPrecio(item.precio * item.cantidad)}
                </strong>

                <button type="button"
                    class="boton-tabla eliminar"
                    data-quitar="${item.id}">
                    Quitar
                </button>
            </div>
        `).join("");

        lista.querySelectorAll("[data-quitar]")
            .forEach(boton => {
                boton.addEventListener("click", () => {
                    carrito = carrito.filter(
                        item => item.id !== Number(boton.dataset.quitar)
                    );

                    mostrarCarrito();
                });
            });
    }

    const total = carrito.reduce(
        (suma, item) => suma + item.precio * item.cantidad,
        0
    );

    document.getElementById("total").textContent =
        formatoPrecio(total);
}

// VACIAR CARRITO
function vaciarCarrito() {
    carrito = [];
    mostrarCarrito();
}

window.vaciarCarrito = vaciarCarrito;

// REGISTRAR PEDIDO
formPedido.addEventListener("submit", async evento => {
    evento.preventDefault();

    if (!carrito.length) {
        alert("Agrega al menos un producto al carrito.");
        return;
    }

    const nombre = document.getElementById("nombre").value.trim();
    const direccion = document.getElementById("direccion").value.trim();
    const telefono = document.getElementById("telefono").value.trim();

    const items = carrito.map(item => ({
        id: item.id,
        cantidad: item.cantidad
    }));

    const { data, error } = await supabaseClient.rpc("crear_pedido", {
        p_nombre: nombre,
        p_direccion: direccion,
        p_telefono: telefono,
        p_items: items
    });

    if (error) {
        console.error("Error al registrar pedido:", error);
        alert(
            "No se pudo registrar el pedido: " +
            (error.message || "revisa la configuración de Supabase.")
        );
        return;
    }

    alert(
        `Pedido registrado correctamente. Folio: ${data.pedidoId}. ` +
        `Total: $${formatoPrecio(data.total)} MXN`
    );

    formPedido.reset();
    carrito = [];
    mostrarCarrito();
});

// MOSTRAR GRÁFICAS
async function mostrarGrafica() {
    panelGraficas.hidden = false;

    const conteos = categoriasLista.map(cat => ({
        nombre: cat.nombre,
        cantidad: productos.filter(
            p => String(p.categoria_id) === String(cat.id)
        ).length
    }));

    const canvas = document.getElementById("graficaCategorias");

    if (grafica) grafica.destroy();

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
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 }
                }
            }
        }
    });

    panelGraficas.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

// BOTÓN GRÁFICAS
btnGraficas.addEventListener("click", () => {
    if (panelGraficas.hidden) {
        mostrarGrafica();
        btnGraficas.textContent = "Ocultar gráficas";
    } else {
        panelGraficas.hidden = true;
        btnGraficas.textContent = "Ver gráficas";
    }
});

// IMPRIMIR
btnImprimir.addEventListener("click", () => {
    window.print();
});

// INICIAR SISTEMA
async function iniciar() {
    try {
        await cargarCategorias();
        await cargarProductos();
        mostrarCarrito();
    } catch (error) {
        console.error("No se pudo iniciar el sistema:", error);

        productosContenedor.innerHTML =
            '<p class="mensaje-carga">Error de conexión. Revisa conexion.js y Supabase.</p>';
    }
}

buscar.addEventListener("input", mostrarProductos);
categoria.addEventListener("change", mostrarProductos);

iniciar();