import React, { useContext } from "react";
import { AuthContext, AuthContextProvider } from "./AuthContext";
import { ExperimentProvider } from "@/context/ExperimentContext";

interface Props {
    children: React.ReactNode;
}

const AllContexts = ({ children }: Props) => {
    const existingAuth = useContext(AuthContext);

    const inner = <ExperimentProvider>{children}</ExperimentProvider>;

    if (existingAuth) {
        return inner;
    }

    return (
        <AuthContextProvider>
            {inner}
        </AuthContextProvider>
    );
};

export default AllContexts;
