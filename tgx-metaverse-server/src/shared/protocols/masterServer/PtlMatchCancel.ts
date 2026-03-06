export interface ReqMatchCancel {
    /** Authentication token */
    token: string;
}

export interface ResMatchCancel {
    /** Success status */
    success: boolean;
    /** Error message if failed */
    message?: string;
}
