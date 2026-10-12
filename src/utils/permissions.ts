import { GuildMember, PermissionsBitField } from "discord.js";
import { ConfigService } from "../database/configService";

export class PermissionService {
  /**
   * Normaliza texto para comparações sem acentos
   */
  private static normalize(text: string): string {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  /**
   * Verifica se o membro pertence à Fundação ou Direção (ou possui permissão de Administrador)
   */
  static async isManagement(member: GuildMember): Promise<boolean> {
    // 1. Administradores nativos do Discord têm sempre acesso garantido
    if (member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return true;
    }

    // 2. Busca configuração no Neon passando a guild para auto-preencher cargos se necessário
    const config = await ConfigService.getConfig(member.guild.id, member.guild);
    const userRoleIds = member.roles.cache.map((r) => r.id);

    const hasFundacao = config.fundacaoRoleId
      ? userRoleIds.includes(config.fundacaoRoleId)
      : false;
    const hasDirecao = config.direcaoRoleId
      ? userRoleIds.includes(config.direcaoRoleId)
      : false;

    if (hasFundacao || hasDirecao) {
      return true;
    }

    // 3. Fallback imediato: verifica diretamente se o membro tem um cargo cujo nome seja Fundação ou Direção
    const hasMatchingRole = member.roles.cache.some((role) => {
      const normalizedName = this.normalize(role.name);
      return (
        normalizedName.includes("fundacao") ||
        normalizedName.includes("fundador") ||
        normalizedName.includes("direcao") ||
        normalizedName.includes("diretoria")
      );
    });

    return hasMatchingRole;
  }

  /**
   * Verifica se o membro pertence à equipa de Staff (ou cargos superiores)
   */
  static async isStaff(member: GuildMember): Promise<boolean> {
    const isMng = await this.isManagement(member);
    if (isMng) return true;

    const config = await ConfigService.getConfig(member.guild.id, member.guild);
    const userRoleIds = member.roles.cache.map((r) => r.id);

    const hasStaffConfigured = config.staffRoleId
      ? userRoleIds.includes(config.staffRoleId)
      : false;

    if (hasStaffConfigured) {
      return true;
    }

    // Fallback por nome
    return member.roles.cache.some((role) => {
      const normalizedName = this.normalize(role.name);
      return normalizedName.includes("staff") || normalizedName.includes("equipa");
    });
  }
}