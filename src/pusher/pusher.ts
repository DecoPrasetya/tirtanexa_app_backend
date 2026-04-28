import Pusher from 'pusher';
import { env } from '../config/env';

export const pusher = new Pusher({
  appId: env.PUSHER_APP_ID,
  key: env.PUSHER_KEY,
  secret: env.PUSHER_SECRET,
  cluster: env.PUSHER_CLUSTER,
  useTLS: true,
});

/**
 * Trigger event to a specific tournament channel
 */
export async function triggerTournamentEvent(
  tournamentId: string,
  event: string,
  data: Record<string, unknown>
): Promise<void> {
  const channel = `tournament-${tournamentId}`;
  await pusher.trigger(channel, event, data);
}
