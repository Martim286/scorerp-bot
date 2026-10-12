import { Message, PartialMessage, TextChannel } from "discord.js";
import { ConfigService } from "../database/configService";
import { createScoreEmbed, SCORE_COLORS } from "../utils/theme";

export async function onMessageDelete(message: Message | PartialMessage) {
  // Ignora se não houver autor (mensagem não armazenada em cache), se for bot ou fora de servidor
  if (!message.author || message.author.bot || !message.guild) return;

  const config = await ConfigService.getConfig(message.guild.id);
  if (!config.msgLogsChannelId) return;

  try {
    const logChannel = (await message.guild.channels.fetch(
      config.msgLogsChannelId
    )) as TextChannel;

    if (!logChannel) return;

    const content = message.content
      ? message.content
      : "*Nenhum texto disponível (possível anexo, imagem ou mensagem antiga não armazenada em cache)*";

    const logEmbed = createScoreEmbed(
      `🗑️ MENSAGEM APAGADA`,
      `> 👤 **Autor:** <@${message.author.id}> (${message.author.tag})\n` +
        `> 📍 **Canal:** <#${message.channel.id}>\n\n` +
        `**Conteúdo da Mensagem:**\n\`\`\`${content.slice(0, 1000)}\`\`\``,
      SCORE_COLORS.WARNING
    );

    await logChannel.send({ embeds: [logEmbed] });
  } catch (error) {
    console.error("[SCORE RP] Erro ao enviar log de mensagem apagada:", error);
  }
}