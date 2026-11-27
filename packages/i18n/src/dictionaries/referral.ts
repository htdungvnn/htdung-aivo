/**
 * The copy of the referral program.
 *
 * Every number of the rules is a variable: the client shows the rules the
 * server returns.
 */
export const referral = {
  vi: {
    "referral.title": "Mời bạn bè",
    "referral.lead":
      "Bạn bè dùng mã của bạn được thêm {inviteeDays} ngày AIVO Pro. Mỗi người bạn mời được, bạn nhận {inviterDays} ngày Pro (tối đa {maxRewards} lần).",
    "referral.codeLabel": "Mã mời của bạn",
    "referral.share": "Chia sẻ lời mời",
    "referral.copy": "Sao chép liên kết",
    "referral.copied": "Đã sao chép liên kết mời.",
    "referral.shareFailed": "Không chia sẻ được. Hãy thử lại.",
    "referral.shareMessage":
      "Mình đang dùng AIVO để lên kế hoạch ăn uống và tập luyện. Đăng ký bằng liên kết này để được thêm {days} ngày AIVO Pro: {url}",
    "referral.stats":
      "{invited} người đã dùng mã của bạn. Bạn đã nhận {days} ngày Pro.",
    "referral.redeemTitle": "Bạn có mã mời?",
    "referral.redeemLead":
      "Nhập mã của bạn bè để được thêm {days} ngày AIVO Pro. Chỉ dùng được một mã, trong 14 ngày đầu của bản dùng thử.",
    "referral.redeemLabel": "Mã mời",
    "referral.redeemPlaceholder": "VD: ABCD2345",
    "referral.redeem": "Dùng mã",
    "referral.redeeming": "Đang áp dụng…",
    "referral.redeemed": "Đã áp dụng mã mời. Bạn được thêm {days} ngày AIVO Pro.",
    "referral.redeemedBefore": "Bạn đã dùng một mã mời.",
    "referral.invalidFormat": "Mã mời gồm 8 chữ cái và chữ số.",
    "referral.loadFailed": "Không tải được chương trình mời bạn bè.",
    "referral.loading": "Đang tải chương trình mời bạn bè…",
    "referral.programBadge": "Chương trình đối tác AIVO",
    "referral.maxDays": "Tối đa {days} ngày Pro",
    "referral.headline": "Mời bạn bè, nhận trọn",
    "referral.headlineAccent": "{days} ngày AIVO Pro miễn phí",
    "referral.rules":
      "Bạn bè dùng mã nhận ngay {inviteeDays} ngày Pro. Với mỗi người kích hoạt thành công, bạn được cộng {inviterDays} ngày Pro tự động.",
    "referral.codeTitle": "Mã giới thiệu độc quyền của bạn",
    "referral.copyCode": "Sao chép",
    "referral.codeCopied": "Đã sao chép mã mời.",
    "referral.shareCta": "Chia sẻ lời mời với bạn bè ngay",
    "referral.invitedCount": "Đã mời: {count} bạn",
    "referral.remainingCount": "Còn lại: {count} lượt",
    "referral.redeemHint":
      "Nhập mã của bạn bè để được kích hoạt thêm {days} ngày AIVO Pro không giới hạn (áp dụng 1 lần duy nhất trong 14 ngày đầu).",
    "referral.openProgram": "Xem chương trình mời bạn bè",
  },
  en: {
    "referral.title": "Invite friends",
    "referral.lead":
      "Friends who use your code get {inviteeDays} more days of AIVO Pro. For each friend, you get {inviterDays} day of Pro (up to {maxRewards} times).",
    "referral.codeLabel": "Your invite code",
    "referral.share": "Share the invite",
    "referral.copy": "Copy the link",
    "referral.copied": "Invite link copied.",
    "referral.shareFailed": "Sharing did not work. Please try again.",
    "referral.shareMessage":
      "I'm using AIVO to plan my meals and workouts. Sign up with this link to get {days} more days of AIVO Pro: {url}",
    "referral.stats":
      "{invited} people used your code. You earned {days} days of Pro.",
    "referral.redeemTitle": "Have an invite code?",
    "referral.redeemLead":
      "Enter the code of a friend to get {days} more days of AIVO Pro. You can use one code, in the first 14 days of your trial.",
    "referral.redeemLabel": "Invite code",
    "referral.redeemPlaceholder": "E.g. ABCD2345",
    "referral.redeem": "Use the code",
    "referral.redeeming": "Applying…",
    "referral.redeemed": "Invite code applied. You got {days} more days of AIVO Pro.",
    "referral.redeemedBefore": "You have already used an invite code.",
    "referral.invalidFormat": "An invite code has 8 letters and digits.",
    "referral.loadFailed": "The invite program could not be loaded.",
    "referral.loading": "Loading the invite program…",
    "referral.programBadge": "AIVO partner program",
    "referral.maxDays": "Up to {days} days of Pro",
    "referral.headline": "Invite friends, get up to",
    "referral.headlineAccent": "{days} free days of AIVO Pro",
    "referral.rules":
      "Your friends get {inviteeDays} days of Pro right away with the code. For every friend who activates it, you get {inviterDays} days of Pro automatically.",
    "referral.codeTitle": "Your exclusive invite code",
    "referral.copyCode": "Copy",
    "referral.codeCopied": "The invite code is copied.",
    "referral.shareCta": "Share the invite with your friends",
    "referral.invitedCount": "Invited: {count} friends",
    "referral.remainingCount": "Left: {count} slots",
    "referral.redeemHint":
      "Enter the code of a friend to activate {days} more days of AIVO Pro (one code only, in the first 14 days).",
    "referral.openProgram": "See the invite program",
  },
} as const;
