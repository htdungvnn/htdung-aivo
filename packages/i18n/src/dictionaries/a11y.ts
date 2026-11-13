/**
 * The accessibility copy of AIVO.
 *
 * These strings are never shown on screen. They are the names a screen reader
 * announces, so they have to describe the control in one short phrase.
 */
export const a11y = {
  vi: {
    "a11y.skipToContent": "Bỏ qua để tới nội dung",
    "a11y.openMenu": "Mở menu",
    "a11y.closeMenu": "Đóng menu",
    "a11y.goBack": "Quay lại",
    "a11y.decrease": "Giảm {label}",
    "a11y.increase": "Tăng {label}",
    "a11y.verificationDigit": "Chữ số xác thực thứ {index}",
    "a11y.primaryNavigation": "Điều hướng chính",
    "a11y.mobileNavigation": "Điều hướng trên di động",
    "a11y.footerNavigation": "Điều hướng chân trang",
    "a11y.removeMeal": "Xoá bữa {meal}",
    "a11y.removeFood": "Xoá {name}",
    "a11y.portionOf": "Khối lượng của {name} theo gram",
    "a11y.photoPreview": "Bữa ăn bạn sắp quét",
  },
  en: {
    "a11y.skipToContent": "Skip to content",
    "a11y.openMenu": "Open menu",
    "a11y.closeMenu": "Close menu",
    "a11y.goBack": "Go back",
    "a11y.decrease": "Decrease {label}",
    "a11y.increase": "Increase {label}",
    "a11y.verificationDigit": "Verification digit {index}",
    "a11y.primaryNavigation": "Primary",
    "a11y.mobileNavigation": "Primary mobile",
    "a11y.footerNavigation": "Footer",
    "a11y.removeMeal": "Remove the {meal} meal",
    "a11y.removeFood": "Remove {name}",
    "a11y.portionOf": "Portion of {name} in grams",
    "a11y.photoPreview": "The meal you are about to scan",
  },
} as const;
