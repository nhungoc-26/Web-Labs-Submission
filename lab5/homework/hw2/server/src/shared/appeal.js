/**
 * Deterministic appeal template. Pure function: the client shows exactly this
 * text in the consent dialog and the server recomputes it before storing.
 * Inputs must already be validated by draftCommunityAppealInput.
 */
export function composeAppeal({ player, tone, language, authorAlias, statement }, clips, banDate = '2026-09-23') {
  const list = clips.map((c, i) => `${i + 1}. ${c.title} (${c.stage})`).join('\n');
  if (language === 'en') {
    const opener =
      tone === 'formal'
        ? `To the PUBG Esports integrity team,\n\nWe respectfully request a transparent review of the sanction announced on ${banDate} against ${player}.`
        : `Requesting a transparent review of ${player}'s ${banDate} sanction.`;
    return `${opener}\n\nCommunity statement (${authorAlias}):\n${statement}\n\nReferenced clips:\n${list}\n\nWe ask that the evidence and the rules communicated to participants be published, and that the player's right to explanation and appeal under PUBG Esports procedures be honoured.`;
  }
  const opener =
    tone === 'formal'
      ? `Kính gửi bộ phận liêm chính PUBG Esports,\n\nCộng đồng trân trọng đề nghị xem xét lại một cách minh bạch án phạt công bố ngày ${banDate} đối với tuyển thủ ${player}.`
      : `Đề nghị xem xét minh bạch án phạt ngày ${banDate} của ${player}.`;
  return `${opener}\n\nÝ kiến cộng đồng (${authorAlias}):\n${statement}\n\nClip tham chiếu:\n${list}\n\nChúng tôi đề nghị công bố bằng chứng và quy định đã thông báo cho người tham gia, đồng thời bảo đảm quyền giải trình và kháng nghị của tuyển thủ theo quy trình PUBG Esports.`;
}
