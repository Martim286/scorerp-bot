import { Guild } from "discord.js";
import prisma from "./prisma";

export class ConfigService {
  /**
   * Normaliza texto para facilitar correspondência de nomes de cargos (remove acentos e espaços extras)
   */
  private static normalizeName(text: string): string {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  /**
   * Procura no servidor um cargo que coincida com uma lista de nomes possíveis
   */
  private static findRoleByName(guild: Guild, aliases: string[]): string | null {
    const role = guild.roles.cache.find((r) => {
      const normalizedRoleName = this.normalizeName(r.name);
      return aliases.some((alias) => normalizedRoleName.includes(this.normalizeName(alias)));
    });
    return role ? role.id : null;
  }

  /**
   * Obtém as configurações do servidor.
   * Se o parâmetro 'guild' for passado, auto-preenche cargos que ainda não tenham sido configurados.
   */
  static async getConfig(guildId: string, guild?: Guild) {
    let config = await prisma.guildConfig.findUnique({
      where: { guildId },
    });

    if (!config) {
      config = await prisma.guildConfig.create({
        data: {
          guildId,
        },
      });
    }

    // Auto-preenchimento inteligente de cargos no servidor se a Guild for fornecida
    if (guild && guild.roles.cache.size > 0) {
      const updates: Record<string, string> = {};

      if (!config.fundacaoRoleId) {
        const found = this.findRoleByName(guild, ["fundacao", "fundador", "founder", "dono"]);
        if (found) updates.fundacaoRoleId = found;
      }

      if (!config.direcaoRoleId) {
        const found = this.findRoleByName(guild, ["direcao", "diretoria", "management", "administracao"]);
        if (found) updates.direcaoRoleId = found;
      }

      if (!config.staffRoleId) {
        const found = this.findRoleByName(guild, ["staff", "equipa", "moderador", "mod"]);
        if (found) updates.staffRoleId = found;
      }

      if (!config.cidadaoRoleId) {
        const found = this.findRoleByName(guild, ["cidadao", "verificado", "membro", "morador"]);
        if (found) updates.cidadaoRoleId = found;
      }

      if (!config.streamerRoleId) {
        const found = this.findRoleByName(guild, ["streamer", "criador", "creator"]);
        if (found) updates.streamerRoleId = found;
      }

      if (!config.parceiroRoleId) {
        const found = this.findRoleByName(guild, ["parceiro", "partner", "patrocinio"]);
        if (found) updates.parceiroRoleId = found;
      }

      // Se encontrou novos cargos para preencher, grava imediatamente na base de dados
      if (Object.keys(updates).length > 0) {
        config = await prisma.guildConfig.update({
          where: { guildId },
          data: updates,
        });
      }
    }

    return config;
  }

  /**
   * Atualiza qualquer campo da configuração do servidor
   */
  static async updateConfig(guildId: string, data: any) {
    return await prisma.guildConfig.upsert({
      where: { guildId },
      update: data,
      create: {
        guildId,
        ...data,
      },
    });
  }

  /**
   * Alterna o estado (ligado/desligado) de um módulo
   */
  static async toggleModule(guildId: string, moduleKey: string) {
    const config = await this.getConfig(guildId);
    const currentValue = (config as any)[moduleKey] ?? true;

    return await this.updateConfig(guildId, {
      [moduleKey]: !currentValue,
    });
  }
}