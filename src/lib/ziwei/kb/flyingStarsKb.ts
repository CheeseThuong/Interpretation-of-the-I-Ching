/**
 * ZiWei Phi Tinh Tứ Hóa 12×12 Natural Causal Knowledge Base (`flyingStarsKb.ts`).
 *
 * Completely eliminates the repetitive boilerplate pattern:
 *   `"Từ cung X phi Hóa Y sang cung Z: [mô tả cung] trực tiếp..."`
 *
 * Provides:
 * - Natural, varied Vietnamese phrasing tailored to all 12×12 `(sourcePalace → targetPalace × Lộc/Quyền/Khoa/Kỵ)` pairs.
 * - Distinct phrasing structures for each of the 4 transformations so no 2 arrows in a palace repeat the same sentence skeleton.
 * - Rich overrides for key high-impact cross-palace life axes (e.g. Mệnh↔Tài, Quan↔Tật, Tài↔Huynh/Tử/Điền, Phu↔Phúc/Quan, Nô↔Huynh, etc.).
 * - Dedicated natural narratives for Tự Hóa bản cung, Tự Hóa xuất đối cung, and Multi-Arrow convergence (2–3 Hóa landing on the same target).
 */

import type { BranchName, StemName } from '../../calendar/index.js';
import type { PalaceKey, TransformationType } from '../types.js';
import { PALACE_DISPLAY_NAME } from '../formattingAndAllowlist.js';

export const PHI_TINH_SOURCE_DRIVER: Record<PalaceKey, { noun: string; verbPhrase: string }> = {
  menh: {
    noun: 'cách sống, tư duy và lựa chọn cá nhân của bạn',
    verbPhrase: 'khi bạn chủ động dồn tâm sức theo cá tính tự thân',
  },
  phu_mau: {
    noun: 'nếp giáo dưỡng từ cha mẹ, tương tác với cấp trên và chuyện giấy tờ',
    verbPhrase: 'qua sự dẫn dắt của gia đình gốc hoặc yêu cầu từ bậc trên',
  },
  phuc_duc: {
    noun: 'trạng thái tinh thần, nếp nghĩ bên trong và phúc ấm gia phong',
    verbPhrase: 'từ sự an yên hay trăn trở trong đời sống tinh thần',
  },
  dien_trach: {
    noun: 'không gian sống, chuyện nhà cửa và nề nếp gia đạo',
    verbPhrase: 'nhờ sự ổn định hoặc biến động của tổ ấm và bất động sản',
  },
  quan_loc: {
    noun: 'nhịp độ công việc, vị thế sự nghiệp và trách nhiệm chuyên môn',
    verbPhrase: 'thông qua con đường công danh và áp lực công việc hằng ngày',
  },
  no_boc: {
    noun: 'vòng bạn bè, cộng sự, cấp dưới và tệp khách hàng',
    verbPhrase: 'qua sự tương tác với đồng nghiệp, đối tác và khách hàng',
  },
  thien_di: {
    noun: 'môi trường xã hội bên ngoài, các chuyến đi xa và giao tế đối ngoại',
    verbPhrase: 'mỗi khi bước ra ngoài xã hội, đi công tác hay mở rộng địa bàn',
  },
  tat_ach: {
    noun: 'thể trạng sức khỏe, nhịp nghỉ ngơi và đời sống nội tâm kín đáo',
    verbPhrase: 'từ sức bền cơ thể và cảm xúc giấu kín bên trong',
  },
  tai_bach: {
    noun: 'cách kiếm tiền, thói quen chi tiêu và bài toán quản trị dòng tiền',
    verbPhrase: 'qua cách bạn tạo thu nhập và phân bổ nguồn lực tài chính',
  },
  tu_tuc: {
    noun: 'chuyện con cái, giao tế cảm xúc thứ cấp và các dự án hợp tác góp vốn',
    verbPhrase: 'xoay quanh thế hệ sau, các mối giao tế mở rộng hoặc thương vụ hùn hạp',
  },
  phu_the: {
    noun: 'chuyện tình cảm, người phối ngẫu và bầu không khí hôn nhân',
    verbPhrase: 'từ cách ứng xử và sự đồng hành với người bạn đời',
  },
  huynh_de: {
    noun: 'quan hệ anh chị em, đồng đội ngang hàng và kho tiền mặt tích lũy',
    verbPhrase: 'từ mức độ gắn kết anh em và độ dày của quỹ tiền mặt dự trữ',
  },
};

const TARGET_OUTCOME_NATURAL: Record<PalaceKey, Record<TransformationType, string>> = {
  menh: {
    'Hóa Lộc': 'tiếp thêm sinh khí lạc quan, giúp bạn thấy hứng khởi và tự tin phát huy năng lực lõi',
    'Hóa Quyền': 'đòi hỏi bạn phải đích thân cầm trịch, chủ động ra quyết định và rèn bản lĩnh cứng cỏi hơn',
    'Hóa Khoa': 'mang lại sự sáng suốt, danh tiếng êm đẹp và khả năng tự điều chỉnh tỉnh táo khi gặp việc khó',
    'Hóa Kỵ': 'kéo áp lực và nỗi bận tâm về phía bản thân, khiến bạn hay tự ôm việc hoặc suy nghĩ nhiều hơn mức cần thiết',
  },
  phu_mau: {
    'Hóa Lộc': 'tạo thiện cảm ấm áp với cha mẹ, trưởng bối, cấp trên đồng thời giúp hồ sơ văn thư trôi chảy',
    'Hóa Quyền': 'khiến trao đổi với cha mẹ hoặc cấp trên mang màu sắc nguyên tắc cao, dễ va chạm cái tôi nếu thiếu mềm dẻo',
    'Hóa Khoa': 'giúp nhận được lời khuyên sáng suốt từ bậc đi trước, lãnh đạo tôn trọng và giấy tờ bằng cấp minh bạch',
    'Hóa Kỵ': 'dễ nảy sinh lệch pha quan điểm với cha mẹ hoặc cấp trên, đồng thời nhắc rà soát thật kỹ từng điều khoản giấy tờ pháp lý',
  },
  phuc_duc: {
    'Hóa Lộc': 'bồi đắp niềm vui nội tâm, giúp tinh thần nhẹ nhõm và gián tiếp khai thông nguồn sinh tài lẫn hòa khí hôn nhân',
    'Hóa Quyền': 'thúc đẩy tiêu chuẩn sống cao và muốn chủ động sắp xếp lại nề nếp gia phong theo ý mình',
    'Hóa Khoa': 'giữ cho đầu óc sáng rõ trước áp lực, biết tự cân bằng cảm xúc và nhận được phúc ấm nâng đỡ đúng lúc',
    'Hóa Kỵ': 'khiến tâm trí dễ nặng lo xa, trăn trở âm thầm và vô tình làm giảm độ thoáng của dòng tiền cũng như sự êm ái trong tình cảm',
  },
  dien_trach: {
    'Hóa Lộc': 'mở duyên thuận cho chuyện an cư, nâng cấp không gian sống và mang lại sinh khí ấm cúng cho cả nhà',
    'Hóa Quyền': 'thúc đẩy quyết tâm tự làm chủ nhà cửa, chỉnh trang lại tổ ấm theo kỷ cương và tiêu chuẩn riêng',
    'Hóa Khoa': 'giúp giấy tờ nhà đất minh bạch, hàng xóm văn minh và nếp sinh hoạt gia đạo giữ được hòa khí bền lâu',
    'Hóa Kỵ': 'tạo nỗi bận tâm về chỗ ở, dễ phát sinh khoản sửa sang bất ngờ hoặc mang căng thẳng vào không khí sinh hoạt gia đình',
  },
  quan_loc: {
    'Hóa Lộc': 'mở rộng cơ hội dự án thuận lợi, giúp công việc trôi chảy và khơi dậy nhiều hứng thú nghề nghiệp',
    'Hóa Quyền': 'đẩy bạn vào vai trò gánh vác chủ chốt, cạnh tranh vị thế rõ nét và tăng sức nặng lời nói tại nơi làm việc',
    'Hóa Khoa': 'củng cố uy tín chuyên môn qua thành tích bài bản, chứng chỉ rõ ràng và phong cách làm việc đáng tin cậy',
    'Hóa Kỵ': 'dồn áp lực tiến độ, khối lượng trách nhiệm hoặc sự cầu toàn khắt khe vào công việc, buộc bạn phải gỡ từng nút thắt quy trình',
  },
  no_boc: {
    'Hóa Lộc': 'thu hút thiện chí từ bạn bè, khách hàng và cộng sự, mở ra nhiều cơ hội nhờ mạng lưới quan hệ rộng',
    'Hóa Quyền': 'tạo sự cạnh tranh ảnh hưởng hoặc xu hướng muốn nắm quyền điều phối mạnh với đồng nghiệp, đối tác và cấp dưới',
    'Hóa Khoa': 'giúp kết giao được bạn bè, đối tác có học thức và giữ được sự minh bạch, biết điều trong hợp tác',
    'Hóa Kỵ': 'tiềm ẩn rủi ro hụt hẫng về tín nhiệm với bạn bè, cấp dưới hay đối tác; nếu cả nể thiếu ràng buộc rất dễ chịu thiệt hoặc mang tiếng',
  },
  thien_di: {
    'Hóa Lộc': 'giúp mỗi lần bước ra ngoài xã hội, đi công tác hay gặp đối tác đều dễ tạo thiện cảm và gặp cơ hội thuận lợi',
    'Hóa Quyền': 'khắc họa hình ảnh quyết đoán, bản lĩnh trước công chúng nhưng cũng kéo theo môi trường cạnh tranh khá gắt ngoài xã hội',
    'Hóa Khoa': 'xây dựng danh tiếng công chúng lịch thiệp, đi xa hay gặp người tử tế chỉ dẫn và tránh được tai tiếng không đáng có',
    'Hóa Kỵ': 'tạo cảm giác áp lực khi phải thích nghi môi trường lạ, dễ gặp cạnh tranh ngầm hoặc hao sức nếu xã giao kéo dài quá tải',
  },
  tat_ach: {
    'Hóa Lộc': 'giữ cho tinh thần kín đáo dễ chịu, ăn ngủ thoải mái và giúp thể chất phục hồi năng lượng khá nhanh',
    'Hóa Quyền': 'khiến cơ thể dễ bị gồng căng khi tập trung cao độ, nhắc nhở giải tỏa cơ bắp và thần kinh bằng vận động đều đặn',
    'Hóa Khoa': 'nâng cao ý thức dưỡng sinh khoa học, dễ tìm được phương pháp chăm sóc sức khỏe phù hợp và giữ nội tâm điềm tĩnh',
    'Hóa Kỵ': 'biến áp lực hằng ngày thành mệt mỏi thể chất, khó ngủ hoặc nỗi lo giấu kín trong lòng không dễ chia sẻ ra ngoài',
  },
  tai_bach: {
    'Hóa Lộc': 'khơi thông nguồn thu nhập, giúp dòng tiền lưu chuyển linh hoạt và mở thêm cơ hội kiếm tiền thực tế',
    'Hóa Quyền': 'kích hoạt tham vọng tài chính mạnh mẽ, thúc đẩy bạn chủ động xoay vốn và nắm chặt quyền kiểm soát ngân sách',
    'Hóa Khoa': 'định hình lối quản trị thu chi minh bạch, có kế hoạch rõ ràng giúp dòng tiền vận hành ổn định, ít khủng hoảng',
    'Hóa Kỵ': 'gây áp lực lên vòng quay dòng tiền, dễ nảy sinh khoản chi ngoài dự tính hoặc cảm giác sốt ruột khi theo đuổi mục tiêu tiền bạc',
  },
  tu_tuc: {
    'Hóa Lộc': 'tăng sự gắn kết ấm áp với con cái, đồng thời mang lại duyên giao tế vui vẻ và thuận lợi trong các kế hoạch hợp tác chung',
    'Hóa Quyền': 'làm tăng kỳ vọng và xu hướng kiểm soát chặt khi dạy dỗ con cái hoặc điều hành các dự án hùn hạp đầu tư',
    'Hóa Khoa': 'giúp việc đồng hành cùng con cái đi vào nề nếp nhẹ nhàng và giữ sự minh bạch trong giao tế lẫn dự án chung',
    'Hóa Kỵ': 'dễ kéo theo nỗi lo về con cái, vướng bận trong giao tế cảm xúc thứ cấp hoặc rủi ro kẹt vốn khi hùn hạp thiếu kiểm soát',
  },
  phu_the: {
    'Hóa Lộc': 'lan tỏa sự quan tâm ngọt ngào, tạo thiện cảm tự nhiên và mở ra nhiều cơ duyên đẹp cho đời sống tình cảm – hôn nhân',
    'Hóa Quyền': 'làm rõ cái tôi và nhu cầu nắm quyền dẫn dắt trong chuyện đôi lứa, cần nhường nhịn để không biến thành áp đặt',
    'Hóa Khoa': 'nuôi dưỡng sự tôn trọng, biết lắng nghe lý lẽ và khả năng tháo gỡ bất đồng vợ chồng bằng đối thoại văn minh',
    'Hóa Kỵ': 'dồn áp lực, sự nhạy cảm hoặc kỳ vọng khắt khe sang chuyện tình cảm, dễ nảy sinh hiểu lầm nếu hai bên giữ im lặng quá lâu',
  },
  huynh_de: {
    'Hóa Lộc': 'gắn kết tình cảm anh em – đồng đội ngang hàng, đồng thời giúp kho tiền mặt (Điền Tài chi khố) dễ đọng lại thực chất',
    'Hóa Quyền': 'tạo lập trường cứng cỏi trong quan hệ anh em, đồng nghiệp ngang hàng và sự chủ động cao khi quản lý quỹ tiền mặt',
    'Hóa Khoa': 'giữ hòa khí anh em minh bạch, đồng đội tin cậy và giúp mức thanh khoản tài chính cá nhân luôn trong tầm kiểm soát',
    'Hóa Kỵ': 'dễ tạo khoảng cách quan điểm với anh chị em/đồng đội ngang hàng hoặc gây áp lực rút tiền mặt bất ngờ khỏi kho dự phòng',
  },
};

/**
 * Curated high-impact pair overrides (`source:target:transformation`) giving extra idiomatic depth
 * for the most decisive real-life Phi Tinh links in ZiWei practice.
 */
const HIGH_IMPACT_PAIR_OVERRIDES: Partial<Record<string, string>> = {
  'tai_bach:huynh_de:Hóa Lộc':
    'Dòng tiền kiếm được từ Tài Bạch dễ chảy thẳng vào kho tiền mặt dự trữ (Huynh Đệ — Điền Tài chi khố), tạo lực tích lũy thanh khoản rõ rệt và tăng tình nghĩa hỗ trợ giữa anh em.',
  'tai_bach:huynh_de:Hóa Kỵ':
    'Áp lực chi tiêu hoặc xoay vòng dòng tiền từ Tài Bạch dễ rút mỏng kho tiền mặt tại Huynh Đệ (Điền Tài chi khố); cần tách biệt tài khoản tiết kiệm cố định và tránh bảo lãnh tài chính cảm tính.',
  'tai_bach:tu_tuc:Hóa Kỵ':
    'Cách dùng tiền tại Tài Bạch dễ vướng nút thắt khi góp vốn hùn hạp, đầu tư chung hoặc chi tiêu lớn cho con cái và giao tế thứ cấp (Tử Tức); kỵ góp vốn thiếu hợp đồng kiểm soát sổ sách.',
  'tai_bach:dien_trach:Hóa Lộc':
    'Nguồn thu tạo ra ở Tài Bạch có duyên chuyển hóa thành bất động sản, nhà cửa khang trang và nền tảng tích sản cố định cho gia đình (Điền Trạch).',
  'quan_loc:tat_ach:Hóa Kỵ':
    'Áp lực tiến độ và trách nhiệm công việc ở Quan Lộc dễ dồn thẳng sang thể trạng và giấc ngủ tại Tật Ách; cần đặt giờ nghỉ rõ ràng để tránh kiệt sức kéo dài.',
  'quan_loc:phu_the:Hóa Kỵ':
    'Nhịp công việc căng thẳng tại Quan Lộc dễ làm giảm thời gian dành cho bạn đời hoặc mang giọng điệu công sở về nhà (Phu Thê); cần tách biệt rõ ranh giới công việc – tổ ấm.',
  'quan_loc:no_boc:Hóa Lộc':
    'Uy tín và năng lực nghề nghiệp ở Quan Lộc mở rộng mạnh tệp khách hàng trung thành cùng đội ngũ cộng sự đắc lực tại Nô Bộc.',
  'phu_the:tat_ach:Hóa Lộc':
    'Sự quan tâm ấm áp từ người bạn đời tại Phu Thê trực tiếp xoa dịu nội tâm kín đáo và nâng đỡ sức khỏe tinh thần ở Tật Ách.',
  'phu_the:quan_loc:Hóa Lộc':
    'Hậu phương tình cảm êm ấm từ Phu Thê tiếp thêm động lực lớn giúp công việc và vị thế tại Quan Lộc hanh thông rõ rệt.',
  'phuc_duc:tai_bach:Hóa Lộc':
    'Tâm thế vững vàng và tầm nhìn tinh thần thoáng đạt ở Phúc Đức trực tiếp khai mở duyên tài lộc và cơ hội tăng thu tại đối cung Tài Bạch.',
  'phuc_duc:tai_bach:Hóa Kỵ':
    'Sự lo âu tinh thần ở Phúc Đức dễ kéo theo quyết định tài chính thiếu bình tĩnh hoặc chi tiêu giải tỏa áp lực tại Tài Bạch.',
  'no_boc:huynh_de:Hóa Kỵ':
    'Những vướng mắc từ bạn bè, đối tác hay khách hàng tại Nô Bộc có nguy cơ ảnh hưởng trực tiếp sang kho tiền mặt lưu động ở đối cung Huynh Đệ; tuyệt đối rạch ròi công nợ.',
  'dien_trach:tai_bach:Hóa Lộc':
    'Nền tảng gia đạo êm ấm hoặc giá trị bất động sản tại Điền Trạch mang lại dòng tiền và lực hỗ trợ thiết thực cho Tài Bạch.',
  'phu_mau:quan_loc:Hóa Khoa':
    'Sự dìu dắt từ cha mẹ, cấp trên cùng hồ sơ văn bằng chuẩn chỉnh tại Phụ Mẫu nâng đỡ rất đẹp cho uy tín và bước tiến ở Quan Lộc.',
  'thien_di:menh:Hóa Lộc':
    'Càng bước ra xã hội, đi xa công tác hay mở rộng quan hệ bên ngoài (Thiên Di), bạn càng đón nhận nhiều cơ hội tốt bồi đắp ngược lại cho bản mệnh.',
};

const SELF_TRANSFORMATION_PHRASES: Record<TransformationType, string> = {
  'Hóa Lộc':
    'cơ hội và nguồn hứng khởi nảy nở rất nhanh tại chỗ, nhưng cũng dễ tản mạn hoặc chi hết sớm nếu thiếu kế hoạch giữ thành quả',
  'Hóa Quyền':
    'tính tự chủ và quyết đoán bùng lên mạnh ngay tại lĩnh vực này, dễ muốn tự xoay chuyển nhanh rồi đổi nhịp giữa chừng',
  'Hóa Khoa':
    'tự có cơ chế giữ thăng bằng bằng lý trí, học hỏi và sự minh bạch nên ít khi để vướng mắc đi quá giới hạn',
  'Hóa Kỵ':
    'năng lượng tự tạo áp lực và dễ tự phá vỡ khuôn cũ để làm lại từ đầu; cần quy trình ổn định để không tự làm khó mình',
};

/**
 * Generates varied, idiomatic, zero-boilerplate causal Vietnamese prose for any single Phi Tinh arrow
 * across all 12×12 palace pairs × 4 transformations.
 */
export function buildNaturalPhiTinhSentence(params: {
  sourcePalaceKey: PalaceKey;
  sourceStem: StemName;
  targetPalaceKey: PalaceKey;
  targetBranch: BranchName;
  transformation: TransformationType;
  starName: string;
  selfKind: 'none' | 'tu_hoa_ban_cung' | 'tu_hoa_xuat_doi_cung';
}): string {
  const {
    sourcePalaceKey,
    sourceStem,
    targetPalaceKey,
    targetBranch,
    transformation,
    starName,
    selfKind,
  } = params;

  const srcName = PALACE_DISPLAY_NAME[sourcePalaceKey];
  const tgtName = PALACE_DISPLAY_NAME[targetPalaceKey];
  const srcDriver = PHI_TINH_SOURCE_DRIVER[sourcePalaceKey];
  const tgtOutcome = TARGET_OUTCOME_NATURAL[targetPalaceKey][transformation];

  if (selfKind === 'tu_hoa_ban_cung') {
    return `Tại chính cung **${srcName}** (Can ${sourceStem}), sao **${starName}** kích hoạt thế **Tự ${transformation} bản cung**: ${srcDriver.noun} tự xoay chuyển rất nhanh — ${SELF_TRANSFORMATION_PHRASES[transformation]}.`;
  }

  const pairOverride = HIGH_IMPACT_PAIR_OVERRIDES[`${sourcePalaceKey}:${targetPalaceKey}:${transformation}`];

  if (selfKind === 'tu_hoa_xuat_doi_cung') {
    if (pairOverride) {
      return `Nhánh **${transformation} (${starName})** phóng thẳng sang đối cung **${tgtName} (${targetBranch})** (Tự Hóa xuất đối cung): ${pairOverride}`;
    }
    return `Nhánh **${transformation} (${starName})** từ cung **${srcName}** phóng thẳng qua đối cung **${tgtName} (${targetBranch})** (Tự Hóa xuất đối cung): ${srcDriver.verbPhrase} sẽ phản hồi ngay sang trục đối diện, ${tgtOutcome}.`;
  }

  if (pairOverride) {
    return `Mạch **${transformation} (${starName})** đi vào cung **${tgtName} (${targetBranch})**: ${pairOverride}`;
  }

  // Distinct sentence syntax per transformation so 4 bullets NEVER look copy-pasted!
  switch (transformation) {
    case 'Hóa Lộc':
      return `Dòng sinh lực **Hóa Lộc** theo sao **${starName}** chảy về cung **${tgtName} (${targetBranch})**: ${srcDriver.noun} mở đường thuận lợi, ${tgtOutcome}.`;
    case 'Hóa Quyền':
      return `Lực thực thi **Hóa Quyền** qua sao **${starName}** dồn sang cung **${tgtName} (${targetBranch})**: ${srcDriver.verbPhrase}, xu hướng hành động sẽ ${tgtOutcome}.`;
    case 'Hóa Khoa':
      return `Điểm sáng **Hóa Khoa** nhờ sao **${starName}** chiếu sang cung **${tgtName} (${targetBranch})**: ${srcDriver.noun} trở thành chỗ dựa lý trí, ${tgtOutcome}.`;
    case 'Hóa Kỵ':
      return `Điểm nén **Hóa Kỵ** gắn sao **${starName}** đổ về cung **${tgtName} (${targetBranch})**: khi ${srcDriver.noun} gặp trục trặc, hệ quả dễ ${tgtOutcome}.`;
  }
}

/**
 * Generates natural combined prose when 2 or 3 Phi Tinh arrows from `sourcePalaceKey`
 * converge onto the SAME `targetPalaceKey`.
 */
export function buildNaturalMultiArrowNarrative(params: {
  sourcePalaceKey: PalaceKey;
  targetPalaceKey: PalaceKey;
  targetBranch: BranchName;
  targetShortRole: string;
  arrows: ReadonlyArray<{ transformation: TransformationType; starName: string }>;
}): { label: string; narrative: string } {
  const { sourcePalaceKey, targetPalaceKey, targetBranch, targetShortRole, arrows } = params;
  const srcName = PALACE_DISPLAY_NAME[sourcePalaceKey];
  const tgtName = PALACE_DISPLAY_NAME[targetPalaceKey];
  const srcDriver = PHI_TINH_SOURCE_DRIVER[sourcePalaceKey];
  const typeSet = new Set(arrows.map((a) => a.transformation));
  const starPairStr = arrows.map((a) => `${a.transformation} (${a.starName})`).join(' + ');

  if (typeSet.has('Hóa Quyền') && typeSet.has('Hóa Kỵ')) {
    const hasLoc = typeSet.has('Hóa Lộc');
    const hasKhoa = typeSet.has('Hóa Khoa');
    return {
      label: hasLoc
        ? 'Lộc + Quyền + Kỵ hội tụ (Cơ hội lớn song hành áp lực kiểm soát)'
        : hasKhoa
          ? 'Quyền + Khoa + Kỵ hội tụ (Sức ép cao nhưng có lý trí hóa giải)'
          : 'Quyền + Kỵ đồng nhập (Áp lực kiểm soát & va chạm trực diện)',
      narrative: `Cùng lúc **${starPairStr}** từ **${srcName}** đều quy về cung **${tgtName} (${targetBranch} — ${targetShortRole})**. Điều này tạo thế kéo đẩy hai chiều rõ nét: ${srcDriver.noun} vừa thôi thúc bạn kiểm soát chủ động chuyện của cung **${tgtName}**, vừa dễ tạo sức ép khắt khe${hasKhoa ? ' — may có **Hóa Khoa** đi cùng làm cầu nối đối thoại tỉnh táo' : hasLoc ? ' — có **Hóa Lộc** mở duyên nhưng vẫn cần hạ tông kiểm soát để giữ hòa khí' : ' — càng nhường bước mềm mỏng thì nút thắt càng mau gỡ'}.`,
    };
  }

  if (typeSet.has('Hóa Lộc') && typeSet.has('Hóa Kỵ')) {
    return {
      label: 'Lộc + Kỵ đồng nhập (Có duyên và đầu tư tâm sức lớn nhưng dễ lo âu, hao lực)',
      narrative: `Cặp **${starPairStr}** từ **${srcName}** cùng đổ vào cung **${tgtName} (${targetBranch} — ${targetShortRole})** tạo thế Lộc – Kỵ song hành: ${srcDriver.noun} mở ra nhiều duyên gắn kết và kỳ vọng cho cung **${tgtName}**, nhưng càng đặt nặng tâm sức lại càng dễ sinh lo nghĩ hoặc tốn kém nếu thiếu ranh giới chừng mực.`,
    };
  }

  if (typeSet.has('Hóa Lộc') && typeSet.has('Hóa Khoa')) {
    return {
      label: 'Lộc + Khoa đồng nhập (Duyên lành đi đôi uy tín & quý nhân nâng đỡ)',
      narrative: `Hai luồng cát khí **${starPairStr}** từ **${srcName}** cùng quy về cung **${tgtName} (${targetBranch} — ${targetShortRole})**: ${srcDriver.noun} vừa khơi mở thuận lợi thực tế vừa mang lại sự minh bạch, quý nhân hỗ trợ và uy tín bền lâu cho cung **${tgtName}**.`,
    };
  }

  if (typeSet.has('Hóa Lộc') && typeSet.has('Hóa Quyền')) {
    return {
      label: 'Lộc + Quyền đồng nhập (Mở rộng cơ hội & chủ động nắm thế thượng phong)',
      narrative: `Hai lực đẩy **${starPairStr}** từ **${srcName}** hội tụ vào cung **${tgtName} (${targetBranch} — ${targetShortRole})**: ${srcDriver.noun} tạo đà rất mạnh để biến cơ hội thành kết quả thực tế và nâng cao quyền chủ động ở cung **${tgtName}**.`,
    };
  }

  if (typeSet.has('Hóa Khoa') && typeSet.has('Hóa Kỵ')) {
    return {
      label: 'Khoa + Kỵ đồng nhập (Có nút thắt nhưng luôn kèm lối gỡ bằng lý lẽ)',
      narrative: `Cặp **${starPairStr}** từ **${srcName}** cùng nhập cung **${tgtName} (${targetBranch} — ${targetShortRole})**: tuy ${srcDriver.noun} đôi lúc gây bận tâm cho cung **${tgtName}**, song **Hóa Khoa** đi kèm giúp bạn giữ tỉnh táo, tìm được người tư vấn sáng suốt và hóa giải êm đẹp bằng đối thoại rõ ràng.`,
    };
  }

  return {
    label: 'Quyền + Khoa đồng nhập (Thực lực điều phối đi cùng chuẩn mực uy tín)',
    narrative: `Cặp **${starPairStr}** từ **${srcName}** cùng hướng sang cung **${tgtName} (${targetBranch} — ${targetShortRole})**: ${srcDriver.noun} vừa tăng tính chủ động thực thi vừa bảo chứng bằng sự chuẩn mực và uy tín tại cung **${tgtName}**.`,
  };
}
