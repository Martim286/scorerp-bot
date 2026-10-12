import { Client, ActivityType, PresenceStatusData } from "discord.js";
import { ConfigService } from "../database/configService";

export class PresenceService {
  private static currentIndex = 0;
  private static intervalTimer: NodeJS.Timeout | null = null;

  /**
   * Converte a string de tipo de atividade no enumerador oficial do Discord.js
   */
  private static getActivityType(type?: string | null): ActivityType {
    switch (type?.toLowerCase()) {
      case "playing":
        return ActivityType.Playing;
      case "listening":
        return ActivityType.Listening;
      case "competing":
        return ActivityType.Competing;
      case "streaming":
        return ActivityType.Streaming;
      case "watching":
      default:
        return ActivityType.Watching;
    }
  }

  /**
   * Converte a string de status no formato aceite pelo Discord.js
   */
  private static getStatus(status?: string | null): PresenceStatusData {
    switch (status?.toLowerCase()) {
      case "idle":
        return "idle";
      case "dnd":
        return "dnd";
      case "online":
      default:
        return "online";
    }
  }

  /**
   * Atualiza a presença do bot de imediato
   */
  static async updatePresenceNow(client: Client) {
    try {
      if (!client.user) return;

      const guildId = process.env.GUILD_ID;
      const guild = guildId
        ? client.guilds.cache.get(guildId)
        : client.guilds.cache.first();

      const memberCount = guild ? guild.memberCount : 0;
      const serverName = guild ? guild.name : "Score RP";

      let statusStr = "online";
      let activityTypeStr = "Watching";
      let texts: string[] = [];

      if (guild) {
        const config = (await ConfigService.getConfig(guild.id, guild)) as any;
        statusStr = config.presenceStatus || "online";
        activityTypeStr = config.presenceType || "Watching";
        texts = Array.isArray(config.presenceTexts) && config.presenceTexts.length > 0
          ? config.presenceTexts
          : [];
      }

      // Se a Direção ainda não definiu mensagens próprias, usa a rotação padrão oficial
      if (texts.length === 0) {
        texts = [
          "Score RP • {members} Cidadãos",
          "Acompanha as novidades no Discord",
          "Suporte & Tickets 24/7",
        ];
      }

      this.currentIndex = this.currentIndex % texts.length;
      const rawText = texts[this.currentIndex];

      // Substitui as variáveis dinâmicas
      const formattedText = rawText
        .replace(/\{members\}/g, memberCount.toString())
        .replace(/\{count\}/g, memberCount.toString())
        .replace(/\{server\}/g, serverName);

      client.user.setPresence({
        status: this.getStatus(statusStr),
        activities: [
          {
            name: formattedText,
            type: this.getActivityType(activityTypeStr),
          },
        ],
      });

      this.currentIndex = (this.currentIndex + 1) % texts.length;
    } catch (err) {
      console.error("[PRESENCE] Erro ao atualizar presença dinâmica:", err);
    }
  }

  /**
   * Inicia o ciclo periódico de rotação da presença
   */
  static startPresenceLoop(client: Client, intervalSeconds: number = 20) {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
    }

    // Executa imediatamente a primeira vez
    this.updatePresenceNow(client);

    // Configura o temporizador para rotação periódica
    this.intervalTimer = setInterval(() => {
      this.updatePresenceNow(client);
    }, Math.max(intervalSeconds, 10) * 1000);
  }
}