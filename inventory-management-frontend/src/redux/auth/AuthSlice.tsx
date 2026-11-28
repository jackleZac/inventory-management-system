import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../store";

interface AuthState {
  username: string | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
}

interface LoginPayload {
  username: string;
  isAdmin: boolean;
}


const storedToken = localStorage.getItem("token");
const storedUsername = localStorage.getItem("username");
const storedIsAdmin = localStorage.getItem("isAdmin");

const initialState: AuthState = {
  username: storedToken ? storedUsername : null,
  isAdmin: Boolean(storedToken) && storedIsAdmin === "true",
  isAuthenticated: Boolean(storedToken),
};


const AuthSlice = createSlice({
  name: "AuthSliceName",
  initialState,
  reducers: {
    LoginUser: (state, action: PayloadAction<LoginPayload>) => {
      state.username = action.payload.username;
      state.isAdmin = action.payload.isAdmin;
      state.isAuthenticated = true;
    },

    LogoutUser: (state) => {
      state.username = null;
      state.isAdmin = false;
      state.isAuthenticated = false;
    },
  },
});

export const { LoginUser, LogoutUser } = AuthSlice.actions;

export const selectUsername = (state: RootState) =>
  state.AuthSliceName.username;

export const selectRole = (state: RootState) =>
  state.AuthSliceName.isAdmin;

export const selectIsAuthenticated = (state: RootState) =>
  state.AuthSliceName.isAuthenticated;

export default AuthSlice.reducer;
