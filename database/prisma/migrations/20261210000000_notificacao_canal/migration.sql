-- Avisos de canal (D63, fase 3): uma notificação sem destinatário vai para o canal de anúncios do
-- nag4eyes em vez de virar DM. As DMs continuam com o Discord ID preenchido.
ALTER TABLE "notificacao" ALTER COLUMN "discord_id" DROP NOT NULL;
