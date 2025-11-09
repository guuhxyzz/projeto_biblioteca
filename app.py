import os
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS # Importa o CORS

# --- CONFIGURAÇÃO INICIAL ---

# Define o caminho absoluto para o diretório do app
basedir = os.path.abspath(os.path.dirname(__file__))

# Inicializa o aplicativo Flask
app = Flask(__name__)

# Habilita o CORS para permitir que o frontend (em outra 'origem') 
# acesse nossa API
CORS(app) 

# Configura o banco de dados SQLite
# O arquivo 'biblioteca.db' será criado no mesmo diretório
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'biblioteca.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Inicializa a extensão SQLAlchemy
db = SQLAlchemy(app)


# --- DEFINIÇÃO DOS MODELOS (TABELAS) ---

# Modelo para a tabela 'Livro'
class Livro(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    titulo = db.Column(db.String(200), nullable=False)
    autor = db.Column(db.String(100), nullable=False)
    ano_publicacao = db.Column(db.Integer, nullable=True)
    # Definimos 'Disponível' como o valor padrão
    status = db.Column(db.String(50), default='Disponível')

    # Função auxiliar para converter o objeto Livro em um dicionário (JSON)
    def to_dict(self):
        return {
            'id': self.id,
            'titulo': self.titulo,
            'autor': self.autor,
            'ano_publicacao': self.ano_publicacao,
            'status': self.status
        }

# Modelo para a tabela 'Usuario'
class Usuario(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    # 'unique=True' garante que não teremos dois usuários com o mesmo email
    email = db.Column(db.String(100), unique=True, nullable=False) 

    def to_dict(self):
        return {
            'id': self.id,
            'nome': self.nome,
            'email': self.email
        }

# --- ROTAS DA API PARA LIVROS ---

# Rota para CRIAR (POST) um novo livro
@app.route('/livros', methods=['POST'])
def criar_livro():
    # Pega os dados JSON enviados na requisição
    dados = request.get_json()

    # Verifica se todos os campos necessários estão presentes
    if 'titulo' not in dados or 'autor' not in dados:
        return jsonify({'erro': 'Título e Autor são obrigatórios'}), 400

    # Pega o ano_publicacao, se existir (é opcional)
    ano = dados.get('ano_publicacao')

    # Cria um novo objeto Livro com os dados
    novo_livro = Livro(
        titulo=dados['titulo'], 
        autor=dados['autor'], 
        ano_publicacao=ano
    )

    try:
        # Adiciona o novo livro à sessão do banco de dados
        db.session.add(novo_livro)
        # Salva as mudanças no banco de dados
        db.session.commit()
        # Retorna o livro recém-criado em formato JSON
        return jsonify(novo_livro.to_dict()), 201 # 201 = 'Created'
    except Exception as e:
        # Em caso de erro (ex: falha ao salvar), reverte as mudanças
        db.session.rollback()
        return jsonify({'erro': f'Erro ao salvar o livro: {str(e)}'}), 500

# Rota para LISTAR (GET) todos os livros
@app.route('/livros', methods=['GET'])
def listar_livros():
    try:
        # Busca todos os livros no banco de dados
        livros = Livro.query.all()
        
        # Converte a lista de objetos Livro para uma lista de dicionários
        lista_de_livros = [livro.to_dict() for livro in livros]
        
        # Retorna a lista em formato JSON
        return jsonify(lista_de_livros), 200
    except Exception as e:
        return jsonify({'erro': f'Erro ao buscar livros: {str(e)}'}), 500
    
# Rota para ATUALIZAR (PUT) um livro existente
@app.route('/livros/<int:id_livro>', methods=['PUT'])
def atualizar_livro(id_livro):
    # Tenta encontrar o livro no banco pelo ID fornecido na URL
    livro = Livro.query.get(id_livro)
    
    # Se o livro não for encontrado, retorna erro 404
    if not livro:
        return jsonify({'erro': 'Livro não encontrado'}), 404
        
    # Pega os dados JSON enviados na requisição
    dados = request.get_json()

    # Atualiza os campos do livro com os dados recebidos,
    # mantendo o valor antigo se um novo não for enviado.
    livro.titulo = dados.get('titulo', livro.titulo)
    livro.autor = dados.get('autor', livro.autor)
    livro.ano_publicacao = dados.get('ano_publicacao', livro.ano_publicacao)
    livro.status = dados.get('status', livro.status)

    try:
        # Salva as mudanças no banco de dados
        db.session.commit()
        # Retorna o livro com os dados atualizados
        return jsonify(livro.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro ao atualizar o livro: {str(e)}'}), 500

# Rota para EXCLUIR (DELETE) um livro
@app.route('/livros/<int:id_livro>', methods=['DELETE'])
def excluir_livro(id_livro):
    # Tenta encontrar o livro pelo ID
    livro = Livro.query.get(id_livro)
    
    # Se não encontrar, retorna erro 404
    if not livro:
        return jsonify({'erro': 'Livro não encontrado'}), 404
        
    try:
        # Remove o livro da sessão do banco
        db.session.delete(livro)
        # Salva a remoção no banco
        db.session.commit()
        # Retorna uma mensagem de sucesso
        return jsonify({'sucesso': 'Livro excluído com sucesso'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro ao excluir o livro: {str(e)}'}), 500

# --- ROTAS DA API PARA USUÁRIOS ---

# Rota para CRIAR (POST) um novo usuário
@app.route('/usuarios', methods=['POST'])
def criar_usuario():
    dados = request.get_json()

    if 'nome' not in dados or 'email' not in dados:
        return jsonify({'erro': 'Nome e Email são obrigatórios'}), 400

    # Verifica se o email já existe
    if Usuario.query.filter_by(email=dados['email']).first():
        return jsonify({'erro': 'Este email já está cadastrado'}), 409 # 409 = Conflito

    novo_usuario = Usuario(
        nome=dados['nome'], 
        email=dados['email']
    )

    try:
        db.session.add(novo_usuario)
        db.session.commit()
        return jsonify(novo_usuario.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro ao salvar o usuário: {str(e)}'}), 500

# Rota para LISTAR (GET) todos os usuários
@app.route('/usuarios', methods=['GET'])
def listar_usuarios():
    try:
        usuarios = Usuario.query.all()
        lista_de_usuarios = [usuario.to_dict() for usuario in usuarios]
        return jsonify(lista_de_usuarios), 200
    except Exception as e:
        return jsonify({'erro': f'Erro ao buscar usuários: {str(e)}'}), 500

# Rota para buscar (GET) um usuário específico
@app.route('/usuarios/<int:id_usuario>', methods=['GET'])
def buscar_usuario(id_usuario):
    usuario = Usuario.query.get(id_usuario)
    if not usuario:
        return jsonify({'erro': 'Usuário não encontrado'}), 404
    
    return jsonify(usuario.to_dict()), 200

# Rota para buscar (GET) um livro específico
@app.route('/livros/<int:id_livro>', methods=['GET'])
def buscar_livro(id_livro):
    # Tenta encontrar o livro no banco pelo ID
    livro = Livro.query.get(id_livro)
    
    # Se não encontrar, retorna 404
    if not livro:
        return jsonify({'erro': 'Livro não encontrado'}), 404
    
    # Se encontrar, retorna o livro
    return jsonify(livro.to_dict()), 200

# Rota para ATUALIZAR (PUT) um usuário
@app.route('/usuarios/<int:id_usuario>', methods=['PUT'])
def atualizar_usuario(id_usuario):
    usuario = Usuario.query.get(id_usuario)
    if not usuario:
        return jsonify({'erro': 'Usuário não encontrado'}), 404
        
    dados = request.get_json()

    # Atualiza os campos
    usuario.nome = dados.get('nome', usuario.nome)
    usuario.email = dados.get('email', usuario.email)

    # Verifica se o novo email (se fornecido) já existe em outro usuário
    if 'email' in dados:
        email_existente = Usuario.query.filter(Usuario.email == dados['email'], Usuario.id != id_usuario).first()
        if email_existente:
            return jsonify({'erro': 'Este email já pertence a outro usuário'}), 409

    try:
        db.session.commit()
        return jsonify(usuario.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro ao atualizar o usuário: {str(e)}'}), 500

# Rota para EXCLUIR (DELETE) um usuário
@app.route('/usuarios/<int:id_usuario>', methods=['DELETE'])
def excluir_usuario(id_usuario):
    usuario = Usuario.query.get(id_usuario)
    if not usuario:
        return jsonify({'erro': 'Usuário não encontrado'}), 404
        
    try:
        db.session.delete(usuario)
        db.session.commit()
        return jsonify({'sucesso': 'Usuário excluído com sucesso'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro ao excluir o usuário: {str(e)}'}), 500

# --- ROTA DE TESTE ---
# Uma rota simples para verificar se a API está funcionando

@app.route('/')
def index():
    return jsonify({"mensagem": "API da Biblioteca está no ar!"})

if __name__ == '__main__':
    # Cria as tabelas no banco de dados (se não existirem)
    with app.app_context():
        db.create_all()
        
    app.run(debug=True, port=5000) # Roda o servidor na porta 5000