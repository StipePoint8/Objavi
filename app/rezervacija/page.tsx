import { StudioApp } from '@/components/studio-app';
import { requireChatGPTUser } from '../chatgpt-auth';
export const dynamic = 'force-dynamic';
export default async function BookingPage() {
  await requireChatGPTUser('/rezervacija');
  return <StudioApp initialView="booking" />;
}
