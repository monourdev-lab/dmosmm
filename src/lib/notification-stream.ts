// Track active connections by user ID
const CONNECTIONS = new Map<string, Set<ReadableStreamController<any>>>();

// Clean up stale connections periodically (every 5 minutes)
const CLEANUP_INTERVAL = 5 * 60 * 1000;
setInterval(() => {
  const userIdsToDelete: string[] = [];
  CONNECTIONS.forEach((controllers, userId) => {
    if (controllers.size === 0) {
      userIdsToDelete.push(userId);
    }
  });
  userIdsToDelete.forEach(userId => CONNECTIONS.delete(userId));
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
    const encodedMessage = new TextEncoder().encode(message);
    
    let sent = false;
    const controllersToRemove: ReadableStreamController<any>[] = [];
    controllers.forEach(controller => {
      try {
        controller.enqueue(encodedMessage);
        sent = true;
      } catch (error) {
        // Connection might be closed, mark for removal
        controllersToRemove.push(controller);
      }
    });
    
    // Remove failed controllers
    controllersToRemove.forEach(controller => controllers.delete(controller));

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
