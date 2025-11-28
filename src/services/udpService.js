// src/services/udpService.js
import dgram from 'react-native-udp';
import {NetworkInfo} from 'react-native-network-info';
import {EventEmitter} from 'events';
import {Buffer} from 'buffer';

const BROADCAST_PORT = 41234;
const BROADCAST_ADDR = '255.255.255.255'; // broadcast
const DISCOVERY_INTERVAL = 2000; // ms

const MSG_TYPES = {
  DISCOVER: 'DISCOVER',
  INVITE: 'INVITE',
  INVITE_ACCEPT: 'INVITE_ACCEPT',
  MOVE: 'MOVE',
  RESULT: 'RESULT',
  PING: 'PING',
};

class UdpService extends EventEmitter {
  constructor() {
    super();
    this.socket = null;
    this.localPort = BROADCAST_PORT;
    this.localIp = null;
    this.discoveryTimer = null;
    this.peers = {}; // ip -> lastSeen
    this.currentGame = null; // {peerIp, state}
  }

  async init() {
    if (this.socket) return;

    // get local ip
    try {
      this.localIp = await NetworkInfo.getIPV4Address(); // returns '192.168.x.x'
    } catch (e) {
      // fallback
      this.localIp = '0.0.0.0';
    }

    this.socket = dgram.createSocket('udp4');

    this.socket.bind(this.localPort);

    this.socket.once('listening', () => {
      try {
        this.socket.setBroadcast(true);
      } catch (e) {
        /* ignore if not supported */
      }
      const addr = this.socket.address(); // may be { address, port, family }
      this.emit('listening', {localIp: this.localIp, port: addr.port});
      // start discovery
      this.startDiscovery();
    });

    this.socket.on('message', (msg, rinfo) => {
      this._onMessage(msg, rinfo);
    });

    this.socket.on('error', err => {
      this.emit('error', err);
    });
  }

  _onMessage(msg, rinfo) {
    let text;
    try {
      // msg may be Buffer
      text = msg.toString();
      const data = JSON.parse(text);
      const type = data.type;

      // update peers last seen
      if (rinfo && rinfo.address) {
        this.peers[rinfo.address] = Date.now();
        this.emit('peerSeen', rinfo.address);
      }

      switch (type) {
        case MSG_TYPES.DISCOVER:
          // respond to discovery only if from other IP
          if (rinfo.address !== this.localIp) {
            // send a direct reply so the other device knows we exist
            this._sendJson(
              {type: MSG_TYPES.DISCOVER, ip: this.localIp},
              rinfo.address,
            );
          }
          break;

        case MSG_TYPES.INVITE:
          // rinfo.address - remote device
          if (rinfo.address === this.localIp) return;
          this.emit('inviteReceived', {
            from: rinfo.address,
            payload: data.payload || {},
          });
          break;

        case MSG_TYPES.INVITE_ACCEPT:
          this.emit('inviteAccepted', {
            from: rinfo.address,
            payload: data.payload || {},
          });
          break;

        case MSG_TYPES.MOVE:
          // data.move: 'rock' | 'paper' | 'scissors'
          this.emit('moveReceived', {from: rinfo.address, move: data.move});
          break;

        case MSG_TYPES.RESULT:
          this.emit('resultReceived', {
            from: rinfo.address,
            result: data.result,
          });
          break;

        case MSG_TYPES.PING:
          // ignore or reply
          break;

        default:
          // unknown
          break;
      }
    } catch (err) {
      // not JSON, ignore or emit raw
      this.emit('rawMessage', {from: rinfo.address, message: msg});
    }
  }

  _sendJson(obj, targetIp = BROADCAST_ADDR, targetPort = BROADCAST_PORT) {
    if (!this.socket) return;
    try {
      const buf = Buffer.from(JSON.stringify(obj));
      this.socket.send(buf, 0, buf.length, targetPort, targetIp, err => {
        if (err) this.emit('error', err);
      });
    } catch (e) {
      this.emit('error', e);
    }
  }

  startDiscovery() {
    if (this.discoveryTimer) return;
    // broadcast DISCOVER every interval
    this.discoveryTimer = setInterval(() => {
      const payload = {type: MSG_TYPES.DISCOVER, ip: this.localIp};
      this._sendJson(payload, BROADCAST_ADDR, BROADCAST_PORT);
    }, DISCOVERY_INTERVAL);
  }

  stopDiscovery() {
    if (this.discoveryTimer) {
      clearInterval(this.discoveryTimer);
      this.discoveryTimer = null;
    }
  }

  getKnownPeers() {
    // filter stale peers for last 8 seconds
    const now = Date.now();
    const result = Object.keys(this.peers).filter(
      ip => now - this.peers[ip] < 8000 && ip !== this.localIp,
    );
    return result;
  }

  sendInvite(peerIp) {
    this._sendJson(
      {type: MSG_TYPES.INVITE, payload: {from: this.localIp}},
      peerIp,
    );
  }

  acceptInvite(peerIp) {
    this._sendJson(
      {type: MSG_TYPES.INVITE_ACCEPT, payload: {from: this.localIp}},
      peerIp,
    );
  }

  sendMove(peerIp, move) {
    this._sendJson({type: MSG_TYPES.MOVE, move}, peerIp);
  }

  sendResult(peerIp, result) {
    this._sendJson({type: MSG_TYPES.RESULT, result}, peerIp);
  }

  close() {
    try {
      this.stopDiscovery();
      if (this.socket) {
        this.socket.close();
        this.socket = null;
      }
    } catch (e) {
      // ignore
    }
  }
}

const instance = new UdpService();
export default instance;
export {MSG_TYPES};
