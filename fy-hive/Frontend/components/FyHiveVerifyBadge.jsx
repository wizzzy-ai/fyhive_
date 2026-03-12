import { MdVerifiedUser } from "react-icons/md";

export const FyHiveVerifyBadge = ({ size = 24, className = "" }) => (
  <MdVerifiedUser
    size={size}
    className={`fyhive-verify-badge ${className}`}
    title="Verified FyHive User"
    style={{ color: "#fca608" }}
  />
);

export default FyHiveVerifyBadge;
