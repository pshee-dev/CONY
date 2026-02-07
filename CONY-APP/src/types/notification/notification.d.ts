export interface NotificationResponseDto {
  id: number;
  title: string;
  body: string;
  isRead: boolean;
  notificationType?: string; // GEOFENCE, EXPIRY 등
  createdAt: string; // ISO date string
}
