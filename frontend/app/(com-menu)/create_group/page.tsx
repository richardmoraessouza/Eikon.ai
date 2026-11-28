"use client"

import { Suspense } from "react";
import CreateGroupChat from "@/components/groupCharacter/CreateGroupChat/CreateGroupChat";

// Route entry point for the group creation form.
export default function CreateGroup() {
    return (
        <Suspense fallback={<main role="status">Carregando formulário...</main>}>
            <CreateGroupChat />
        </Suspense>
    )
}