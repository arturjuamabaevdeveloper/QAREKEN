/**
 * WebSocket client for QAREKEN Online mode with nickname & invite support.
 */
class NetClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.roomCode = null;
    this.playerId = null;
    this.handlers = {};
  }

  on(event, fn) {
    this.handlers[event] = fn;
  }

  emit(event, data) {
    if (this.handlers[event]) this.handlers[event](data);
  }

  connect(onOpen) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      onOpen();
      return;
    }
    if (this.ws) this.ws.close();

    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    this.ws = new WebSocket(`${proto}//${location.host}`);

    this.ws.onopen = () => {
      this.connected = true;
      onOpen();
    };

    this.ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        this.emit(msg.type, msg);
      } catch {}
    };

    this.ws.onerror = () => {
      this.connected = false;
      this.emit("netError", "Serverge jalǵanıp bolmadı! Node.js serveri islep turǵanın tekseriń.");
    };

    this.ws.onclose = () => {
      this.connected = false;
      this.emit("disconnected");
    };
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  createRoom(maxPlayers, gameMode, nickname) {
    this.connect(() => this.send({ type: "create", maxPlayers, gameMode, nickname }));
  }

  joinRoom(code, nickname) {
    this.connect(() => this.send({ type: "join", code, nickname }));
  }

  startMatch() {
    this.send({ type: "start" });
  }

  sendInput(input) {
    this.send({ type: "input", ...input });
  }

  sendAction(mode, aimAngle) {
    this.send({ type: "action", mode, aimAngle });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.roomCode = null;
    this.playerId = null;
  }
}

window.netClient = new NetClient();
