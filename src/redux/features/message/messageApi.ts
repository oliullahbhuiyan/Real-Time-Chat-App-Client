/* eslint-disable @typescript-eslint/no-explicit-any */
import { baseApi } from "../../api/baseApi";

const messageApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getMyMessagesByConversationId: builder.query({
            query: (conversationId) => ({
                url: `/message/conversationId/${conversationId}?limit=5000`,
                method: "GET"
            })
        }),

   

    }),
})


export const {useGetMyMessagesByConversationIdQuery } = messageApi

export default messageApi.endpoints;