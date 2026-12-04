import { BRAND_NAME, splitBrandName } from "@/lib/brand";
import styles from "./Footer.module.css";

export function FooterLogo() {
  const [plain, accent] = splitBrandName(BRAND_NAME);
  return (
    <span className={styles.logo}>
      {plain}
      {accent && <span className={styles.logoAccent}>{accent}</span>}
    </span>
  );
}
