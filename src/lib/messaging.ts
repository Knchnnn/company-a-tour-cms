// Outbound messages are mocked, as agreed for this phase. Replace `deliver` with a real
// email (SES, Resend...) or WhatsApp Business API call; everything else stays the same.
export type Delivery = "MOCK_SENT" | "SENT" | "FAILED";

export async function deliver(msg: { channel: "EMAIL" | "WHATSAPP"; to: string; subject?: string; body: string }): Promise<Delivery> {
  console.log(`[mock-${msg.channel.toLowerCase()}] to=${msg.to} subject=${msg.subject ?? ""}\n${msg.body}\n`);
  return "MOCK_SENT";
}
