import Fastify from 'fastify';
import cors from '@fastify/cors';
import pg from 'pg';

const app = Fastify();

await app.register(cors, { origin: '*' });

const pool = new pg.Pool({
    user: 'postgres',
    password: 'senai',
    host: 'localhost',
    port: 5432,
    database: 'familia'
});

app.post('/formularios', async (request, reply) => {
    const { nome } = request.body;
    const resultado = await pool.query(
        'INSERT INTO formularios (nome) VALUES ($1) RETURNING *',
        [nome]
    );
    return reply.code(201).send(resultado.rows[0]);
});

app.post('/questoes', async (request, reply) => {
    const { formulario_id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, resposta_correta } = request.body;
    const resultado = await pool.query(
        'INSERT INTO questoes (formulario_id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, resposta_correta) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
        [formulario_id, enunciado, opcao_a, opcao_b, opcao_c, opcao_d, resposta_correta]
    );
    return reply.code(201).send(resultado.rows[0]);
});

app.get('/formularios/:id/questoes', async (request, reply) => {
    const { id } = request.params;
    const resultado = await pool.query('SELECT * FROM questoes WHERE formulario_id = $1', [id]);
    return resultado.rows;
});

app.post('/tentativas', async (request, reply) => {
    const { formulario_id, nome_pai, respostas } = request.body;
    
    const questoesBusca = await pool.query(
        'SELECT id, resposta_correta FROM questoes WHERE formulario_id = $1',
        [formulario_id]
    );
    
    let acertos = 0;
    const questoesDB = questoesBusca.rows;

    respostas.forEach(resp => {
        const questao = questoesDB.find(q => q.id === resp.questao_id);
        if (questao && questao.resposta_correta === resp.escolha) {
            acertos++;
        }
    });

    const resultado = await pool.query(
        'INSERT INTO tentativas (formulario_id, nome_pai, pontuacao) VALUES ($1, $2, $3) RETURNING *',
        [formulario_id, nome_pai, acertos]
    );

    return reply.code(201).send(resultado.rows[0]);
});

app.get('/ranking/:formulario_id', async (request, reply) => {
    const { formulario_id } = request.params;
    const resultado = await pool.query(
        'SELECT nome_pai, pontuacao FROM tentativas WHERE formulario_id = $1 ORDER BY pontuacao DESC',
        [formulario_id]
    );
    return resultado.rows;
});

app.listen({ port: 3000 });