"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { getCurrentUser } from "@/entities/user/api/get-current-user";

export default function AuthSession() {
  const [message, setMessage] = useState("Перевіряю сесію…");

  useEffect(() => {
    getCurrentUser()
      .then((user) => setMessage(`Ви увійшли як ${user.email}`))
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setMessage("Ви не ввійшли в систему");
          return;
        }

        console.error("Не вдалося перевірити сесію", error);
        setMessage("Не вдалося перевірити сесію");
      });
  }, []);

  return <div>{message}</div>;
}
