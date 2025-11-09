// Define a URL base da nossa API Flask
// Nosso frontend e backend estão rodando na mesma máquina (localhost)
// O backend está na porta 5000.
const API_URL = 'http://127.0.0.1:5000';

/**
 * Event Listener que é acionado quando o conteúdo do HTML 
 * foi completamente carregado.
 */
document.addEventListener('DOMContentLoaded', () => {
    // Assim que a página carregar, buscamos e exibimos os livros e usuários
    carregarLivros();
    carregarUsuarios();

    // Encontra os formulários no HTML
    const formLivro = document.getElementById('form-livro');
    const formUsuario = document.getElementById('form-usuario');

    // Adiciona um "escutador" para o evento 'submit'
    // Quando 'form-livro' for enviado, ele chama a função 'adicionarLivro'
    formLivro.addEventListener('submit', adicionarLivro);

    // Quando 'form-usuario' for enviado, ele chama 'adicionarUsuario'
    formUsuario.addEventListener('submit', adicionarUsuario);

    // Encontra as tabelas (o corpo delas)
    const tabelaLivros = document.getElementById('corpo-tabela-livros');
    const tabelaUsuarios = document.getElementById('corpo-tabela-usuarios');

    // Adiciona o "escutador" de cliques na tabela de LIVROS
    tabelaLivros.addEventListener('click', (event) => {
        // Verifica se o alvo do clique foi um botão com a classe 'btn-excluir'
        if (event.target.classList.contains('btn-excluir')) {
            // Pega o ID do livro, que está na primeira célula (<td>) da linha (<tr>)
            // event.target = o botão
            // .closest('tr') = encontra o 'pai' <tr> mais próximo
            // .children[0] = pega a primeira célula (a do ID)
            // .textContent = pega o texto de dentro dela
            const id = event.target.closest('tr').children[0].textContent;
            excluirLivro(id);
        }

        // Se o clique foi no botão EDITAR
        if (event.target.classList.contains('btn-editar')) {
            const id = event.target.closest('tr').children[0].textContent;
            prepararEdicaoLivro(id);
        }
    });

    // Adiciona o "escutador" de cliques na tabela de USUÁRIOS
    tabelaUsuarios.addEventListener('click', (event) => {
        if (event.target.classList.contains('btn-excluir')) {
            const id = event.target.closest('tr').children[0].textContent;
            excluirUsuario(id);
        }
    });
});

/**
 * Função para carregar os livros da API e exibir na tabela.
 */
async function carregarLivros() {
    // Faz uma requisição GET para a rota /livros
    try {
        const response = await fetch(`${API_URL}/livros`);

        if (!response.ok) {
            console.error('Erro ao buscar livros:', response.statusText);
            return;
        }

        const livros = await response.json();
        const tabela = document.getElementById('corpo-tabela-livros');

        // Limpa a tabela antes de adicionar os novos dados
        tabela.innerHTML = '';

        // Itera sobre cada livro e cria uma linha na tabela
        livros.forEach(livro => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${livro.id}</td>
                <td>${livro.titulo}</td>
                <td>${livro.autor}</td>
                <td>${livro.ano_publicacao || 'N/A'}</td>
                <td>${livro.status}</td>
                <td>
                    <button class="btn-editar">Editar</button>
                    <button class="btn-excluir">Excluir</button>
                </td>
            `;
            tabela.appendChild(tr);
        });

    } catch (error) {
        console.error('Falha na requisição de livros:', error);
    }
}

/**
 * Função para carregar os usuários da API e exibir na tabela.
 */
async function carregarUsuarios() {
    try {
        // Faz uma requisição GET para a rota /usuarios
        const response = await fetch(`${API_URL}/usuarios`);

        if (!response.ok) {
            console.error('Erro ao buscar usuários:', response.statusText);
            return;
        }

        const usuarios = await response.json();
        const tabela = document.getElementById('corpo-tabela-usuarios');
        tabela.innerHTML = ''; // Limpa a tabela

        // Itera e cria as linhas da tabela
        usuarios.forEach(usuario => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${usuario.id}</td>
                <td>${usuario.nome}</td>
                <td>${usuario.email}</td>
                <td>
                    <button class="btn-excluir">Excluir</button>
                </td>
            `;
            tabela.appendChild(tr);
        });

    } catch (error) {
        console.error('Falha na requisição de usuários:', error);
    }
}

/**
 * Função para ADICIONAR um novo livro.
 * É chamada quando o formulário 'form-livro' é enviado.
 */
async function adicionarLivro(event) {
    event.preventDefault();

    // Pega os valores dos campos do formulário
    const id = document.getElementById('livro-id').value; // Pega o ID (oculto)
    const titulo = document.getElementById('livro-titulo').value;
    const autor = document.getElementById('livro-autor').value;
    const ano = document.getElementById('livro-ano').value;
    const status = document.getElementById('livro-status').value;

    // Monta o objeto (payload) para enviar para a API
    const livro = {
        titulo: titulo,
        autor: autor,
        ano_publicacao: ano ? parseInt(ano) : null,
        status: status // Inclui o status
    };

    // Se 'id' existir, é uma ATUALIZAÇÃO (PUT). Se não, é uma CRIAÇÃO (POST).
    const metodo = id ? 'PUT' : 'POST';
    const url = id ? `${API_URL}/livros/${id}` : `${API_URL}/livros`;
    // O status de sucesso esperado muda (200 para PUT, 201 para POST)
    const statusSucesso = id ? 200 : 201;

    try {
        const response = await fetch(url, {
            method: metodo,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(livro)
        });

        if (response.status === statusSucesso) {
            const msg = id ? 'Livro atualizado com sucesso!' : 'Livro criado com sucesso!';
            alert(msg);

            carregarLivros(); // Recarrega a tabela
            document.getElementById('form-livro').reset(); // Limpa o formulário
            // Limpa o ID oculto para que o próximo 'submit' seja um POST
            document.getElementById('livro-id').value = '';
        } else {
            const erro = await response.json();
            alert(`Erro ao salvar livro: ${erro.erro}`);
        }
    } catch (error) {
        console.error('Falha ao salvar livro:', error);
        alert('Falha na comunicação com o servidor. Tente novamente.');
    }
}

/**
 * Função para ADICIONAR um novo usuário.
 * É chamada quando o formulário 'form-usuario' é enviado.
 */
async function adicionarUsuario(event) {
    event.preventDefault(); // Impede o recarregamento da página

    // Pega os valores dos campos
    const nome = document.getElementById('usuario-nome').value;
    const email = document.getElementById('usuario-email').value;

    const novoUsuario = {
        nome: nome,
        email: email
    };

    try {
        // Envia a requisição POST para /usuarios
        const response = await fetch(`${API_URL}/usuarios`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(novoUsuario)
        });

        if (response.status === 201) {
            carregarUsuarios(); // Recarrega a tabela de usuários
            document.getElementById('form-usuario').reset(); // Limpa o formulário
        } else {
            const erro = await response.json();
            // Ex: 409 Conflito (email já existe)
            alert(`Erro ao salvar usuário: ${erro.erro}`);
        }
    } catch (error) {
        console.error('Falha ao adicionar usuário:', error);
        alert('Falha na comunicação com o servidor. Tente novamente.');
    }
}

async function excluirLivro(id) {
    // Pede confirmação ao usuário
    if (!confirm(`Tem certeza que deseja excluir o livro ID ${id}?`)) {
        return; // Se o usuário cancelar, a função para
    }

    try {
        // Envia a requisição DELETE para a API
        const response = await fetch(`${API_URL}/livros/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            // Se a exclusão foi OK (Status 200)
            alert('Livro excluído com sucesso!');
            carregarLivros(); // Recarrega a tabela de livros
        } else {
            const erro = await response.json();
            alert(`Erro ao excluir livro: ${erro.erro}`);
        }
    } catch (error) {
        console.error('Falha ao excluir livro:', error);
        alert('Falha na comunicação com o servidor.');
    }
}

/**
 * Função para EXCLUIR um usuário.
 */
async function excluirUsuario(id) {
    if (!confirm(`Tem certeza que deseja excluir o usuário ID ${id}?`)) {
        return;
    }

    try {
        // Envia a requisição DELETE para /usuarios/<id>
        const response = await fetch(`${API_URL}/usuarios/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            alert('Usuário excluído com sucesso!');
            carregarUsuarios(); // Recarrega a tabela de usuários
        } else {
            const erro = await response.json();
            alert(`Erro ao excluir usuário: ${erro.erro}`);
        }
    } catch (error) {
        console.error('Falha ao excluir usuário:', error);
        alert('Falha na comunicação com o servidor.');
    }
}

/**
 * Função para carregar dados de UM livro no formulário para edição.
 */
async function prepararEdicaoLivro(id) {
    try {
        // 1. Busca os dados do livro específico na API
        const response = await fetch(`${API_URL}/livros/${id}`);
        if (!response.ok) {
            alert('Erro ao buscar dados do livro para edição.');
            return;
        }
        const livro = await response.json();

        // 2. Preenche os campos do formulário com os dados do livro
        document.getElementById('livro-id').value = livro.id; // Campo oculto!
        document.getElementById('livro-titulo').value = livro.titulo;
        document.getElementById('livro-autor').value = livro.autor;
        document.getElementById('livro-ano').value = livro.ano_publicacao;
        document.getElementById('livro-status').value = livro.status;

        // 3. (Opcional) Rola a página para o topo, onde está o formulário
        window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (error) {
        console.error('Falha ao preparar edição:', error);
    }
}