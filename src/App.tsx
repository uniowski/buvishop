import "./bootstrap.css";
import "./App.css";
// import "bootstrap/dist/css/bootstrap.min.css";
import { useState, useEffect, type ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import StoreOffer from "./components/store-offer/StroreOffer";
import Layout from "./components/layout/Layout";
import Main from "./components/main/Main";
import LoginPage from "./components/login-page/LoginPage";
import Contact from "./components/contact/Contact";
import Cart from "./components/cart/Cart";
import AddShoe from "./components/add-shoe/AddShoe";
import { getDoc, doc } from "firebase/firestore";
import { firestore } from "./firebaseConfig";

function App() {
  const accessCode = "1234";

  const [userStatus, setUserStatus] = useState("");
  const [currentUserRank, setCurrentUserRank] = useState<string | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  const [currentEmail, setCurrentEmail] = useState("");

  const [showWelocomeScreen, setWelocomeScreen] =
    useState<ReactNode>(undefined);

  useEffect(() => {
    let isCurrentUser = true;
    let welcomeTimeout: ReturnType<typeof setTimeout> | undefined;

    setUserStatus("");
    setCurrentUserRank(null);
    setWelocomeScreen(undefined);

    if (!uid) {
      return;
    }

    const loadUserProfile = async () => {
      try {
        const docSnap = await getDoc(doc(firestore, "users", uid));
        if (!isCurrentUser) return;

        if (!docSnap.exists()) {
          console.error("No user profile found for authenticated user.");
          return;
        }

        const data = docSnap.data();
        const firstName =
          typeof data.firstName === "string" ? data.firstName : "";
        const lastName = typeof data.lastName === "string" ? data.lastName : "";
        const rank = typeof data.rank === "string" ? data.rank : null;
        const welcomeSentence = `Witaj ${firstName} ${lastName}`;

        setUserStatus(
          rank ? `${rank}: ${firstName} ${lastName}` : `${firstName} ${lastName}`
        );
        setCurrentUserRank(rank);

        const letters = welcomeSentence
          .split(" ")
          .map((word) => word.split(""));

        setWelocomeScreen(
          <div id="welcomeDiv">
            {letters.map((word, indexa) => (
              <div className="testerowski" key={indexa}>
                <p className="fs-1 fs-md-2 fs-lg-3">
                  {word.map((letter, indexb) => (
                    <span
                      className="spanWelcome"
                      key={indexb}
                      style={{ animationDelay: `${indexb * 50}ms` }}
                    >
                      {letter}
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        );

        welcomeTimeout = setTimeout(() => {
          if (isCurrentUser) {
            setWelocomeScreen(undefined);
          }
        }, 3000);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        console.error("Error getting document:", errorMessage);
      }
    };

    void loadUserProfile();

    return () => {
      isCurrentUser = false;
      if (welcomeTimeout) clearTimeout(welcomeTimeout);
    };
  }, [uid]);

  function logout() {
    setUid(null);
  }

  return (
    <BrowserRouter>
      <>
        {showWelocomeScreen}
        <Routes>
          <Route
            path="/"
            element={
              <Layout status={userStatus} currentUserRank={currentUserRank} />
            }
          >
            <Route index element={<Main />}></Route>
            <Route
              path="oferta"
              element={
                <StoreOffer uid={uid} currentUserRank={currentUserRank} />
              }
            ></Route>
            <Route path="dodaj" element={<AddShoe />}></Route>
            <Route path="kontakt" element={<Contact />}></Route>
            <Route
              path="koszyk"
              element={<Cart uid={uid} currentUserRank={currentUserRank} />}
            ></Route>
            <Route
              path="zaloguj"
              element={
                <LoginPage
                  logout={logout}
                  accessCode={accessCode}
                  onSetUid={setUid}
                  uid={uid}
                  currentEmail={currentEmail}
                  setCurrentEmail={setCurrentEmail}
                />
              }
            ></Route>
            <Route
              path="*"
              element={
                <StoreOffer uid={uid} currentUserRank={currentUserRank} />
              }
            ></Route>
          </Route>
        </Routes>
      </>
    </BrowserRouter>
  );
}
export default App;
