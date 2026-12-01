
let produtos = JSON.parse(localStorage.getItem("produtos")) || [];
let registros = JSON.parse(localStorage.getItem("registros")) || [];

const titulos = {
    dashboard: "Dashboard",
    estoque: "Estoque",
    cadastro: "Cadastro de produto",
    entrada: "Entrada de estoque",
    saida: "Saída de estoque",
    registros: "Registros"
};

function salvar() {
    localStorage.setItem("produtos", JSON.stringify(produtos));
    localStorage.setItem("registros", JSON.stringify(registros));
}

function navegar(pagina) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.getElementById(pagina).classList.add("active");

    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

    const botao = document.querySelector(`[data-page="${pagina}"]`);
    if (botao) botao.classList.add("active");

    document.getElementById("page-title").textContent = titulos[pagina];

    atualizar();
}

document.querySelectorAll(".nav-btn").forEach(botao => {
    botao.addEventListener("click", () => {
        navegar(botao.dataset.page);
    });
});

function abrirCadastro() {
    navegar("cadastro");
}

function atualizar() {
    document.getElementById("total-produtos").textContent = produtos.length;

    document.getElementById("total-itens").textContent =
        produtos.reduce((total, p) => total + p.quantidade, 0);

    document.getElementById("estoque-baixo").textContent =
        produtos.filter(p => p.quantidade <= p.minimo).length;

    document.getElementById("total-movimentos").textContent = registros.length;

    renderEstoque();
    renderBaixo();
    renderRecentes();
    renderRegistros();
    renderSelects();
}

function renderEstoque(filtro = "") {
    const tbody = document.getElementById("tabela-estoque");

    const lista = produtos.filter(p =>
        p.nome.toLowerCase().includes(filtro.toLowerCase()) ||
        p.codigo.toLowerCase().includes(filtro.toLowerCase())
    );

    tbody.innerHTML = lista.map(p => `
        <tr>
            <td>${esc(p.nome)}</td>
            <td>${esc(p.codigo)}</td>
            <td>${esc(p.categoria)}</td>
            <td>${p.quantidade}</td>
            <td>${p.minimo}</td>
            <td>
                <span class="status ${p.quantidade <= p.minimo ? 'low' : 'ok'}">
                    ${p.quantidade <= p.minimo ? 'Baixo' : 'Normal'}
                </span>
            </td>
        </tr>
    `).join("") || `<tr><td colspan="6" class="empty">Nenhum produto encontrado.</td></tr>`;
}

function renderBaixo() {
    const lista = produtos.filter(p => p.quantidade <= p.minimo);

    document.getElementById("tabela-baixo").innerHTML = lista.map(p => `
        <tr>
            <td>${esc(p.nome)}</td>
            <td>${esc(p.codigo)}</td>
            <td>${p.quantidade}</td>
        </tr>
    `).join("") || `<tr><td colspan="3" class="empty">Nenhum produto com estoque baixo.</td></tr>`;
}

function renderRecentes() {
    document.getElementById("tabela-recentes").innerHTML =
        registros.slice(0, 5).map(r => `
            <tr>
                <td>${esc(r.nome)}</td>
                <td>
                    <span class="status ${r.tipo === 'Entrada' ? 'ok' : 'low'}">
                        ${r.tipo}
                    </span>
                </td>
                <td>${r.quantidade}</td>
                <td>${esc(r.data)}</td>
            </tr>
        `).join("") || `<tr><td colspan="4" class="empty">Nenhuma movimentação.</td></tr>`;
}

function renderRegistros() {
    document.getElementById("tabela-registros").innerHTML =
        registros.map(r => `
            <tr>
                <td>${esc(r.nome)}</td>
                <td>${esc(r.codigo)}</td>
                <td>
                    <span class="status ${r.tipo === 'Entrada' ? 'ok' : 'low'}">
                        ${r.tipo}
                    </span>
                </td>
                <td>${r.quantidade}</td>
                <td>${esc(r.obs || "-")}</td>
                <td>${esc(r.data)}</td>
            </tr>
        `).join("") || `<tr><td colspan="6" class="empty">Nenhum registro.</td></tr>`;
}

function renderSelects() {
    const opcoes = produtos.map(p =>
        `<option value="${p.id}">${esc(p.nome)} (${p.quantidade} disponíveis)</option>`
    ).join("");

    document.getElementById("produto-entrada").innerHTML =
        `<option value="">Selecione um produto</option>` + opcoes;

    document.getElementById("produto-saida").innerHTML =
        `<option value="">Selecione um produto</option>` + opcoes;
}

// Cadastro de produtos
document.getElementById("form-produto").addEventListener("submit", function(e) {
    e.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const codigo = document.getElementById("codigo").value.trim();
    const categoria = document.getElementById("categoria").value.trim();
    const quantidade = Number(document.getElementById("quantidade").value);
    const minimo = Number(document.getElementById("minimo").value);

    if (produtos.some(p => p.codigo.toLowerCase() === codigo.toLowerCase())) {
        alert("Este código já está cadastrado.");
        return;
    }

    const produto = {
        id: Date.now(),
        nome,
        codigo,
        categoria,
        quantidade,
        minimo
    };

    produtos.push(produto);

    if (quantidade > 0) {
        registrar(produto, "Entrada", quantidade, "Cadastro inicial");
    }

    salvar();
    this.reset();
    document.getElementById("quantidade").value = 0;
    document.getElementById("minimo").value = 5;

    alert("Produto cadastrado com sucesso!");
    navegar("estoque");
});

// Entrada
document.getElementById("form-entrada").addEventListener("submit", function(e) {
    e.preventDefault();

    const id = Number(document.getElementById("produto-entrada").value);
    const quantidade = Number(document.getElementById("qtd-entrada").value);
    const obs = document.getElementById("obs-entrada").value.trim();

    const produto = produtos.find(p => p.id === id);

    if (!produto || quantidade <= 0) {
        alert("Selecione um produto e uma quantidade válida.");
        return;
    }

    produto.quantidade += quantidade;

    registrar(produto, "Entrada", quantidade, obs);

    salvar();
    this.reset();

    alert("Entrada registrada com sucesso!");
    atualizar();
});

// Saída
document.getElementById("form-saida").addEventListener("submit", function(e) {
    e.preventDefault();

    const id = Number(document.getElementById("produto-saida").value);
    const quantidade = Number(document.getElementById("qtd-saida").value);
    const obs = document.getElementById("obs-saida").value.trim();

    const produto = produtos.find(p => p.id === id);

    if (!produto || quantidade <= 0) {
        alert("Selecione um produto e uma quantidade válida.");
        return;
    }

    if (quantidade > produto.quantidade) {
        alert("Quantidade insuficiente no estoque!");
        return;
    }

    produto.quantidade -= quantidade;

    registrar(produto, "Saída", quantidade, obs);

    salvar();
    this.reset();

    alert("Saída registrada com sucesso!");
    atualizar();
});

// Registro de movimentações
function registrar(produto, tipo, quantidade, obs) {
    registros.unshift({
        nome: produto.nome,
        codigo: produto.codigo,
        tipo,
        quantidade,
        obs,
        data: new Date().toLocaleString("pt-BR")
    });
}

// Pesquisa
document.getElementById("pesquisa").addEventListener("input", function() {
    renderEstoque(this.value);
});

// Protege textos inseridos contra HTML
function esc(valor) {
    return String(valor).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

atualizar();
