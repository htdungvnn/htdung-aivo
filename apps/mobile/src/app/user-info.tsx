import { UserInfoScreen } from "@/features/profile/screens/user-info-screen";

/**
 * The `user-info` route.
 *
 * The page shows everything about the body and the health of the user, with
 * an action on every row. It opens from the button at the top right of every
 * page that carries a row of tabs.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function UserInfoRoute() {
  return <UserInfoScreen />;
}
