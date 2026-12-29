import { createContext, useContext } from "react";

export const PlaceContext = createContext(null);

export const usePlace = () => useContext(PlaceContext);
