import { useTranslation } from "react-i18next";
import { useState } from "react";

import styles from "../../styles/modules/ShareSuccessModal.module.scss";
import { CheckCircle2, Copy, Check } from "lucide-react";

type ShareSuccessModalProps = {
  sharedRoutineId: string;
  onClose: () => void;
};

const ShareSuccessModal = ({
  sharedRoutineId,
  onClose,
}: ShareSuccessModalProps) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    await navigator.clipboard.writeText(
      `https://setwise.yaryhin.com/shared/routines/${sharedRoutineId}`,
    );
    setCopied(true);
  }

  return (
    <div className="modal">
      <div className="modalContent">
        <h2 className={styles.title}>
          {t("shareSuccessModal.title")} <CheckCircle2 color="#22c55e" />
        </h2>
        <p>{t("shareSuccessModal.text")}</p>
        <div className={styles.linkPreview}>
          <div>
            <p>{t("shareSuccessModal.link")}</p>
            <p className={styles.link}>
              {copied
                ? t("shareSuccessModal.copied")
                : `https://setwise.yaryhin.com/shared/routines/${sharedRoutineId}`}
            </p>
          </div>
          <button onClick={handleCopyLink} aria-label="Copy link">
            {copied ? <Check color="#22c55e" /> : <Copy size={18} />}
          </button>
        </div>
        <button className={styles.closeBtn} onClick={onClose}>
          {t("common.close")}
        </button>
      </div>
    </div>
  );
};

export default ShareSuccessModal;
