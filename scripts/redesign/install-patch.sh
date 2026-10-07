#!/usr/bin/env bash
# Applies the reviewed source patch; does not change running services.
set -Eeuo pipefail
PACKAGE_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
CHECKOUT=${1:-/opt/vianoor-stage21}
PATCH_FILE=${2:-$PACKAGE_DIR/vianoor-redesign.patch}
if [[ ! -f "$PATCH_FILE" ]]; then
  echo 'توقف: فایل patch کنار اسکریپت موجود نیست.' >&2
  exit 1
fi
if ! git -C "$CHECKOUT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo 'توقف: مسیر پروژه یک checkout گیت نیست.' >&2
  exit 1
fi
cd -- "$CHECKOUT"
EXPECTED_HEAD='31493cf7f34a39440f1897ade0edcf17316c90e6'
ACTUAL_HEAD=$(git rev-parse HEAD)
if [[ "$ACTUAL_HEAD" != "$EXPECTED_HEAD" ]]; then
  echo "توقف: نسخهٔ پروژه تغییر کرده است. انتظار=$EXPECTED_HEAD فعلی=$ACTUAL_HEAD" >&2
  exit 1
fi
if [[ -n $(git status --porcelain) ]]; then
  echo 'توقف: پروژه تغییرات ثبت‌نشده دارد؛ ابتدا آنها را ثبت یا ذخیره کنید.' >&2
  exit 1
fi
if [[ ! -f packages/ui/src/home-experience.tsx || ! -f services/profile-service/src/profile.ts ]]; then
  echo 'توقف: ساختار مورد انتظار ویانور در این مسیر نیست.' >&2
  exit 1
fi
if ! git apply --check --index "$PATCH_FILE"; then
  echo 'توقف: نسخهٔ فعلی با patch سازگار نیست؛ هیچ تغییر طراحی اعمال نشد.' >&2
  echo 'باید تغییرات بر اساس نسخهٔ فعلی پروژه ادغام شوند.' >&2
  exit 1
fi
# Verify attribution before changing checkout state.
git var GIT_AUTHOR_IDENT >/dev/null
git var GIT_COMMITTER_IDENT >/dev/null
PREVIOUS_HEAD=$(git rev-parse HEAD)
STAMP=$(date -u +%Y%m%d-%H%M%S)
BACKUP_REF="backup/stage24-redesign-$STAMP"
DESIGN_BRANCH="stage/24-reference-redesign-$STAMP"
git branch "$BACKUP_REF" "$PREVIOUS_HEAD"
git switch -c "$DESIGN_BRANCH"
git apply --index "$PATCH_FILE"
git diff --cached --check
git commit -m 'بازطراحی ویانور با طرح مرجع فارسی و انگلیسی، آیکون‌ها و تصاویر آماده'
printf 'SOURCE_UPDATE=PASS\nPREVIOUS_HEAD=%s\nBRANCH=%s\nBACKUP=%s\n' "$PREVIOUS_HEAD" "$DESIGN_BRANCH" "$BACKUP_REF"
echo 'کد طراحی ثبت شد. سرویس‌های در حال اجرا هنوز تغییر نکرده‌اند.'
echo 'ساخت وب/ادمین باید با NEXT_PUBLIC_BASE_PATH محیط فعلی انجام شود.'
echo 'سرویس profile-service را نیز بسازید؛ سپس bootstrap ترجمه را در محیط دارای کلید موجود اجرا کنید.'
echo 'NEXT_PUBLIC_DESIGN_PREVIEW را برای سایت واقعی فعال نکنید.'
