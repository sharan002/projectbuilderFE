import { createContext, useContext } from 'react'

/** The signed-in counsellor (from /api/auth/counsellor/me), shared with the pages below the shell. */
export const MeContext = createContext({})

/** Counsellors check files with Preview; only CRM admins (or COUNSELLOR_DOWNLOADS=true) can download. */
export const useCanDownload = () => Boolean(useContext(MeContext)?.can_download)
