"""
Testes automatizados de banco de dados e estrutura do sistema ResetBody.
Utiliza apenas a biblioteca padrão do Python (unittest, sqlite3, pathlib).
"""
import sqlite3
import unittest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / "database" / "atividades.db"


class ResetBodyEstruturaETabelaTests(unittest.TestCase):
    def test_arquivos_essenciais_existem(self):
        obrigatorios = [
            ROOT_DIR / "server.js",
            ROOT_DIR / ".env.example",
            ROOT_DIR / "database" / "database.js",
            ROOT_DIR / "src" / "manifest.json",
            ROOT_DIR / "src" / "service-worker.js",
            ROOT_DIR / "src" / "backend" / "models" / "Atividade.js",
            ROOT_DIR / "src" / "backend" / "models" / "Usuario.js",
            ROOT_DIR / "src" / "backend" / "models" / "Salvo.js",
            ROOT_DIR / "src" / "backend" / "models" / "Conquista.js",
            ROOT_DIR / "src" / "backend" / "models" / "Pomodoro.js",
            ROOT_DIR / "src" / "pages" / "index.html",
            ROOT_DIR / "src" / "pages" / "pomodoro.html",
            ROOT_DIR / "src" / "pages" / "salvos.html",
            ROOT_DIR / "src" / "pages" / "conquistas.html",
            ROOT_DIR / "src" / "pages" / "conta.html",
            ROOT_DIR / "src" / "pages" / "login.html",
            ROOT_DIR / "src" / "pages" / "createAcc.html",
        ]
        for caminho in obrigatorios:
            self.assertTrue(caminho.exists(), f"Arquivo obrigatório ausente: {caminho}")

    def test_banco_sqlite_possui_tabelas_e_9_atividades(self):
        self.assertTrue(DB_PATH.exists(), "Banco SQLite database/atividades.db não encontrado.")
        with sqlite3.connect(DB_PATH) as conn:
            tabelas = {
                row[0]
                for row in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()
            }
            esperadas = {
                "atividades",
                "usuarios",
                "sessoes",
                "salvos",
                "rotinas",
                "rotina_itens",
                "historico_atividades",
                "conquistas",
            }
            self.assertTrue(esperadas.issubset(tabelas), f"Tabelas faltando: {esperadas - tabelas}")

            total_atividades = conn.execute("SELECT COUNT(*) FROM atividades").fetchone()[0]
            self.assertGreaterEqual(total_atividades, 9)

            tipos = {
                row[0] for row in conn.execute("SELECT DISTINCT tipo FROM atividades").fetchall()
            }
            self.assertEqual(tipos, {"tempo", "repeticao", "hidratacao"})


if __name__ == "__main__":
    unittest.main(verbosity=2)
