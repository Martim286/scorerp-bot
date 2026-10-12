import { GuildMember, TextChannel } from "discord.js";
import prisma from "../database/prisma";
import { ConfigService } from "../database/configService";
import { createScoreEmbed, SCORE_COLORS } from "../utils/theme";

export async function onGuildMemberAdd(member: GuildMember) {
  const guild = member.guild;
  const config = (await ConfigService.getConfig(guild.id, guild)) as any;

  // 1. Mensagem de Boas-Vindas Configurável
  if (config.moduleWelcome && config.welcomeChannelId) {
    try {
      const welcomeChannel = (await guild.channels.fetch(
        config.welcomeChannelId
      )) as TextChannel;

      if (welcomeChannel) {
        // Título e Descrição (Personalizados ou Padrão)
        const rawTitle =
          config.welcomeTitle || "👋 BEM-VINDO AO SCORE RP!";
        const rawDesc =
          config.welcomeMessage ||
          "Olá {user}, bem-vindo à nossa cidade!\n\n" +
            "• Vai até ao canal de regras/verificação para teres acesso ao servidor.\n" +
            "• Lê as nossas diretrizes para desfrutares do melhor Roleplay.\n\n" +
            "> 👥 Agora somos **{count}** cidadãos registados no Discord!";

        // Substituição inteligente de variáveis dinâmicas
        const formattedTitle = rawTitle
          .replace(/\{user\}/g, member.user.username)
          .replace(/\{count\}/g, guild.memberCount.toString())
          .replace(/\{server\}/g, guild.name);

        const formattedDesc = rawDesc
          .replace(/\{user\}/g, `<@${member.id}>`)
          .replace(/\{username\}/g, member.user.username)
          .replace(/\{count\}/g, guild.memberCount.toString())
          .replace(/\{server\}/g, guild.name);

        const welcomeEmbed = createScoreEmbed(
          formattedTitle,
          formattedDesc,
          SCORE_COLORS.PRIMARY
        ).setThumbnail(member.user.displayAvatarURL());

        await welcomeChannel.send({
          content: `Boas-vindas <@${member.id}>!`,
          embeds: [welcomeEmbed],
        });
      }
    } catch (err) {
      console.error("[SCORE RP] Erro ao enviar mensagem de boas-vindas:", err);
    }
  }

  // 2. Restauro Automático de Cargos (Leave & Rejoin)
  if (config.moduleRoleBackup) {
    try {
      const savedRolesRecord = await prisma.restoredRoles.findUnique({
        where: {
          guildId_userId: {
            guildId: guild.id,
            userId: member.id,
          },
        },
      });

      if (savedRolesRecord && savedRolesRecord.roles.length > 0) {
        const validRoles = savedRolesRecord.roles.filter((rId: string) =>
          guild.roles.cache.has(rId)
        );

        if (validRoles.length > 0) {
          await member.roles.add(validRoles);

          if (config.memberLogsChannelId) {
            const memberLogs = (await guild.channels.fetch(
              config.memberLogsChannelId
            )) as TextChannel;

            if (memberLogs) {
              const restoreEmbed = createScoreEmbed(
                `💾 RESTAURO AUTOMÁTICO DE CARGOS`,
                `O cidadão <@${member.id}> regressou ao servidor e foram restaurados **${validRoles.length}** cargos anteriores.`,
                SCORE_COLORS.SUCCESS
              );
              await memberLogs.send({ embeds: [restoreEmbed] });
            }
          }
        }
      }
    } catch (err) {
      console.error("[SCORE RP] Erro ao restaurar cargos:", err);
    }
  }
}