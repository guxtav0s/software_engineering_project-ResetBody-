class Pomodoro {
  #tempoTrabalho;
  #tempoDescanso;
  #tempoRestante;
  #emExecucao;
  #modoAtual;

  constructor({
    tempoTrabalho = 25,
    tempoDescanso = 5,
    tempoRestante = null,
    emExecucao = false,
    modoAtual = "work"
  } = {}) {
    this.#tempoTrabalho = Number(tempoTrabalho) || 25;
    this.#tempoDescanso = Number(tempoDescanso) || 5;
    this.#modoAtual = ["work", "break"].includes(modoAtual) ? modoAtual : "work";
    this.#tempoRestante = tempoRestante !== null
      ? Number(tempoRestante)
      : (this.#modoAtual === "work" ? this.#tempoTrabalho : this.#tempoDescanso) * 60;
    this.#emExecucao = Boolean(emExecucao);
  }

  get tempoTrabalho() { return this.#tempoTrabalho; }
  get tempoDescanso() { return this.#tempoDescanso; }
  get tempoRestante() { return this.#tempoRestante; }
  get emExecucao() { return this.#emExecucao; }
  get modoAtual() { return this.#modoAtual; }

  iniciar() {
    if (this.#tempoRestante <= 0) {
      this.#tempoRestante = (this.#modoAtual === "work" ? this.#tempoTrabalho : this.#tempoDescanso) * 60;
    }
    this.#emExecucao = true;
  }

  pausar() {
    this.#emExecucao = false;
  }

  alternarModo() {
    this.#modoAtual = this.#modoAtual === "work" ? "break" : "work";
    this.#tempoRestante = (this.#modoAtual === "work" ? this.#tempoTrabalho : this.#tempoDescanso) * 60;
  }

  personalizarIntervalo(t, d) {
    const trabalho = Number(t);
    const descanso = Number(d);
    if (!Number.isInteger(trabalho) || trabalho < 1 || trabalho > 180) {
      throw new Error("O tempo de trabalho deve estar entre 1 e 180 minutos.");
    }
    if (!Number.isInteger(descanso) || descanso < 1 || descanso > 60) {
      throw new Error("O tempo de descanso deve estar entre 1 e 60 minutos.");
    }
    this.#tempoTrabalho = trabalho;
    this.#tempoDescanso = descanso;
    this.#modoAtual = "work";
    this.#tempoRestante = trabalho * 60;
    this.#emExecucao = false;
  }

  toJSON() {
    return {
      tempoTrabalho: this.#tempoTrabalho,
      tempoDescanso: this.#tempoDescanso,
      tempoRestante: this.#tempoRestante,
      emExecucao: this.#emExecucao,
      modoAtual: this.#modoAtual
    };
  }
}

module.exports = Pomodoro;
