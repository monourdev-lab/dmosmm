// Track active connections by user ID
const CONNECTIONS = new Map<string, Set<ReadableStreamController<any>>>();

// Clean up stale connections periodically (every 5 minutes)
const CLEANUP_INTERVAL = 5 * 60 * 1000;
setInterval(() => {
  for (const [userId, controllers] of CONNECTIONS.entries()) {
    if (controllers.size === 0) {
      CONNECTIONS.delete(userId);
    }
  }
}, CLEANUP_INTERVAL);

export { CONNECTIONS };

// Helper function to send notifications to a specific user
export async function sendNotificationToUser(
  userId: string, 
  notification: any, 
  type: 'notification' | 'update' | 'delete' = 'notification'
) {
  try {
    const controllers = CONNECTIONS.get(userId);
    if (!controllers || controllers.size === 0) {
      return false; // No active connections for this user
    }

    const data = JSON.stringify({
      type,
      notification: type === 'delete' ? null : notification,
      notificationId: type === 'delete' ? notification : null,
      timestamp: new Date().toISOString()
    });

    const message = `data: ${data}\n\n`;
    
    let sent = false;
    for (const controller of controllers) {
      try {
        controller.enqueue(message);
        sent = true;
      } catch (error) {
        // Connection might be closed, remove it
        controllers.delete(controller);
      }
    }

    return sent;
  } catch (error) {
    console.error('Error sending notification:', error);
    return false;
  }
}

// Helper function to broadcast notifications to multiple users
export async function broadcastNotification(
  userIds: string[], 
  notification: any, 
  type: 'notification' | 'update' | 'delete' = 'notification'
) {
  try {
    const results = await Promise.all(
      userIds.map(userId => sendNotificationToUser(userId, notification, type))
    );
    
    return results.some(Boolean); // Return true if at least one notification was sent
  } catch (error) {
    console.error('Error broadcasting notification:', error);
    return false;
  }
}
