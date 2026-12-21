// Errore con il motivo da comunicare all'utente, corrisponde a una chiave dei messaggi in notifier.js.

export class SaveError extends Error {
  constructor(reason, message) {
    super(message);
    this.reason = reason;
  }
}
