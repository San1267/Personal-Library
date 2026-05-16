import Image from "next/image";

export default function UserAvatar({ user }) {
  const label = user?.name || user?.email || "User";
  const initial = label.charAt(0).toUpperCase();

  if (user?.image) {
    return (
      <Image
        className="h-11 w-11 rounded-full border border-slate-200 object-cover shadow-sm"
        src={user.image}
        alt={label}
        title={label}
        width={44}
        height={44}
      />
    );
  }

  return (
    <div
      className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-blue-600 text-sm font-semibold text-white shadow-sm"
      title={label}
    >
      {initial}
    </div>
  );
}
