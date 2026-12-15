import { SocketEvents, IQuickAlert, QuickAlertType } from '@packleader/shared';
import { getSocket } from './socket.service';

type QuickAlertCallback = (alert: IQuickAlert) => void;

class QuickAlertService {
  private alertListeners = new Set<QuickAlertCallback>();
  private isListening = false;

  public initListeners(): void {
    if (this.isListening) return;
    const socket = getSocket();
    if (socket) {
      socket.on(SocketEvents.QUICK_ALERT_BROADCAST, (alert: IQuickAlert) => {
        this.notifyListeners(alert);
      });
      this.isListening = true;
    }
  }

  public sendAlert(
    tripId: string,
    type: QuickAlertType,
    user: { id: string; name: string; role?: string },
    coords?: { latitude: number; longitude: number },
    customMessage?: string
  ): void {
    const socket = getSocket();
    if (!socket?.connected) {
      console.warn('[QuickAlert] Socket offline; alert cannot be broadcast');
      return;
    }

    const payload: Partial<IQuickAlert> = {
      tripId,
      type,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      message: customMessage || this.getDefaultMessage(type),
      latitude: coords?.latitude,
      longitude: coords?.longitude,
    };

    socket.emit(SocketEvents.QUICK_ALERT_SEND, payload);
  }

  public onAlert(callback: QuickAlertCallback): () => void {
    this.alertListeners.add(callback);
    this.initListeners();
    return () => {
      this.alertListeners.delete(callback);
    };
  }

  private notifyListeners(alert: IQuickAlert): void {
    this.alertListeners.forEach((cb) => {
      try {
        cb(alert);
      } catch (err) {
        console.warn('[QuickAlert] Listener error:', err);
      }
    });
  }

  public getDefaultMessage(type: QuickAlertType): string {
    switch (type) {
      case QuickAlertType.LOW_FUEL:
        return '⛽ Low Fuel: Pack member needs to refuel soon';
      case QuickAlertType.OBSTACLE_AHEAD:
        return '⚠️ Obstacle Ahead: Hazard or road debris observed';
      case QuickAlertType.PULL_OVER:
        return '🛑 Pull Over: Immediate safe stop requested';
      case QuickAlertType.REGROUP:
        return '🔄 Regroup: Reduce pace and close convoy gap';
      case QuickAlertType.HAZARD_WEATHER:
        return '🌧️ Weather Hazard: Low visibility or slick conditions';
      case QuickAlertType.POLICE_TRAP:
        return '🚔 Police Ahead: Speed enforcement checkpoint noted';
      default:
        return 'Pack Alert Broadcast';
    }
  }
}

export const quickAlertService = new QuickAlertService();
