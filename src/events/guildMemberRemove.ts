import { GuildMember, PartialGuildMember, TextChannel } from "discord.js";
import prisma from "../database/prisma";
import { ConfigService } from "../database/configService";
import { createScoreEmbed, SCORE_COLORS } from "../utils/theme";

export async function onGuildMemberRemove(member: GuildMember | PartialGuildMember) {
  const guild = member.guild;
  const config = (await ConfigService.getConfig(guild.id, guild)) as any;

  // 1. Guardar cargos na base de dados Neon antes de sair
  if (config.moduleRoleBackup && member.roles?.cache) {
    try {
      const currentRoles = member.roles.cache
        .filter((r) => r.id !== guild.id) // Ignora o cargo @everyone
        .map((r) => r.id);

      if (currentRoles.length > 0) {
        await prisma.restoredRoles.upsert({
          where: {
            guildId_userId: {
              guildId: guild.id,
              userId: member.id,
            },
          },
          update: {
            roles: currentRoles,
          },
          create: {
            guildId: guild.id,
            userId: member.id,
            roles: currentRoles,
          },
        });
      }
    } catch (err) {
      console.error("[SCORE RP] Erro ao salvar cargos do membro que saiu:", err);
    }
  }

  // 2. Enviar log / anúncio de saída configurável
  const targetChannelId = config.leaveChannelId || config.memberLogsChannelId;
  if (config.moduleLeave && targetChannelId) {
    try {
      const leaveChannel = (await guild.channels.fetch(
        targetChannelId
      )) as TextChannel;

      if (leaveChannel) {
        const userTag = member.user?.tag ?? `Membro (${member.id})`;
        const userName = member.user?.username ?? `Cidadão (${member.id})`;

        const rawTitle = config.leaveTitle || "🚪 SAÍDA DE MEMBRO";
        const rawDesc =
          config.leaveMessage ||
          "O utilizador **{user}** (<@{userId}>) abandonou o Discord do Score RP.\n" +
            "> 👥 Membros restantes na cidade: **{count}**";

        const formattedTitle = rawTitle
          .replace(/\{user\}/g, userTag)
          .replace(/\{count\}/g, guild.memberCount.toString())
          .replace(/\{server\}/g, guild.name);

        const formattedDesc = rawDesc
          .replace(/\{user\}/g, userTag)
          .replace(/\{username\}/g, userName)
          .replace(/\{userId\}/g, member.id)
          .replace(/\{count\}/g, guild.memberCount.toString())
          .replace(/\{server\}/g, guild.name);

        const leaveEmbed = createScoreEmbed(
          formattedTitle,
          formattedDesc,
          SCORE_COLORS.DANGER
        );

        await leaveChannel.send({ embeds: [leaveEmbed] });
      }
    } catch (err) {
      console.error("[SCORE RP] Erro ao enviar aviso de saída:", err);
    }
  }
}