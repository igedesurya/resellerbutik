package id.resellerbutik;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Base64;
import java.util.Map;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
// The money test asserts shop-wide totals, so it runs before other tests add sales and payments.
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ResellerFlowTest {

    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
    private static final ZoneId ZONE = ZoneId.of("Asia/Makassar");

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry registry) {
        registry.add("app.storage.dir", () -> "build/test-photos");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @Order(1)
    void moneyRulesCancelCreditAndBoutiqueIsolation() throws Exception {
        MvcResult firstLogin = loginResult("owner", "owner123");
        String refresh = refreshValue(firstLogin);
        MvcResult rotated = mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie("refresh_token", refresh)))
                .andExpect(status().isOk())
                .andReturn();
        mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie("refresh_token", refresh)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie("refresh_token", refreshValue(rotated))))
                .andExpect(status().isUnauthorized());

        String token = token(loginResult("owner", "owner123"));
        LocalDate today = LocalDate.now(ZONE);
        String soldAt = today.atTime(12, 0).atZone(ZONE).toInstant().toString();

        String fixedId = createBoutique(token, Map.of("name", "Butik A", "settlementType", "FIXED_COST"));
        String splitId = createBoutique(token, Map.of(
                "name", "Butik B",
                "settlementType", "REVENUE_SPLIT",
                "sharePercent", 70));

        String fixedItem = createItem(token, fixedId, "150000", "100000", "Kemeja");
        String splitItem = createItem(token, splitId, "200000", null, "Celana");
        mockMvc.perform(post("/api/items/" + fixedItem + "/sell")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("soldPrice", 150000, "soldAt", soldAt))))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/items/" + splitItem + "/sell")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("soldPrice", 200000, "soldAt", soldAt))))
                .andExpect(status().isOk());
        mockMvc.perform(multipart("/api/finance/expenses")
                        .param("amount", "10000")
                        .param("category", "Ongkir")
                        .param("spentOn", today.toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        JsonNode summary = summary(token, today);
        assertMoney(summary, "profit", "100000.00");
        assertMoney(summary, "cashBalance", "340000.00");
        assertMoney(summary, "totalDebt", "240000.00");

        mockMvc.perform(post("/api/finance/payments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "boutiqueId", fixedId,
                                "amount", 100000,
                                "paidOn", today.toString()))))
                .andExpect(status().isOk());
        summary = summary(token, today);
        assertMoney(summary, "profit", "100000.00");
        assertMoney(summary, "cashBalance", "240000.00");
        assertMoney(summary, "totalDebt", "140000.00");

        mockMvc.perform(post("/api/items/" + fixedItem + "/cancel")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"disposition\":\"RESTOCK\"}"))
                .andExpect(status().isOk());
        summary = summary(token, today);
        assertMoney(summary, "profit", "50000.00");
        assertMoney(summary, "cashBalance", "90000.00");
        assertMoney(summary, "totalDebt", "140000.00");

        String covered = createItem(token, fixedId, "80000", "30000", "Rok");
        mockMvc.perform(post("/api/items/" + covered + "/sell")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("soldPrice", 80000, "soldAt", soldAt))))
                .andExpect(status().isOk());
        summary = summary(token, today);
        assertMoney(summary, "profit", "100000.00");
        assertMoney(summary, "cashBalance", "170000.00");
        assertMoney(summary, "totalDebt", "140000.00");

        JsonNode feed = json(get("/api/finance/transactions").param("size", "4")
                .header("Authorization", "Bearer " + token));
        assertThat(feed.get("totalItems").asLong()).isEqualTo(6);
        assertThat(feed.get("items")).hasSize(4);
        assertThat(feed.get("hasNext").asBoolean()).isTrue();
        JsonNode kemeja = json(get("/api/finance/transactions").param("q", "kemeja")
                .header("Authorization", "Bearer " + token));
        assertThat(kemeja.get("totalItems").asLong()).isEqualTo(2);
        JsonNode byBoutique = json(get("/api/finance/transactions").param("q", "butik b")
                .header("Authorization", "Bearer " + token));
        assertThat(byBoutique.get("totalItems").asLong()).isEqualTo(1);

        JsonNode debts = json(get("/api/finance/debts").header("Authorization", "Bearer " + token));
        JsonNode fixedDebt = findBy(debts, "boutiqueId", fixedId);
        assertMoney(fixedDebt, "debt", "0.00");
        assertMoney(fixedDebt, "credit", "70000.00");

        String returned = createItem(token, fixedId, "50000", "20000", "Topi");
        mockMvc.perform(post("/api/items/" + returned + "/return")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        String damaged = createItem(token, fixedId, "90000", "50000", "Tas");
        mockMvc.perform(multipart("/api/items/" + damaged + "/damage")
                        .param("amount", "50000")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        summary = summary(token, today);
        assertMoney(summary, "profit", "50000.00");
        assertMoney(summary, "cashBalance", "170000.00");
        assertMoney(summary, "totalDebt", "140000.00");

        mockMvc.perform(post("/api/boutiques/" + splitId + "/users")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"butikb\",\"password\":\"butikb123\",\"name\":\"Butik B\"}"))
                .andExpect(status().isOk());
        String boutiqueToken = token(loginResult("butikb", "butikb123"));
        JsonNode visible = json(get("/api/items").header("Authorization", "Bearer " + boutiqueToken)).get("items");
        assertThat(visible).hasSize(1);
        assertThat(visible.get(0).get("id").asText()).isEqualTo(splitItem);
        JsonNode spoofed = json(get("/api/items")
                .param("boutiqueId", fixedId)
                .header("Authorization", "Bearer " + boutiqueToken)).get("items");
        assertThat(spoofed).hasSize(1);
        assertThat(spoofed.get(0).get("id").asText()).isEqualTo(splitItem);
        mockMvc.perform(get("/api/finance/summary").header("Authorization", "Bearer " + boutiqueToken))
                .andExpect(status().isForbidden());
        JsonNode portal = json(get("/api/portal/summary").header("Authorization", "Bearer " + boutiqueToken));
        assertMoney(portal, "debt", "140000.00");

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"staf\",\"password\":\"staf1234\",\"name\":\"Staf\"}"))
                .andExpect(status().isOk());
        String staffToken = token(loginResult("staf", "staf1234"));
        mockMvc.perform(post("/api/boutiques")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Lain\",\"settlementType\":\"FIXED_COST\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/items").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk());
    }

    @Test
    void searchAndPaginationRunInTheDatabase() throws Exception {
        String token = token(loginResult("owner", "owner123"));
        String linen = createBoutique(token, Map.of("name", "Rumah Linen Cari", "settlementType", "FIXED_COST"));
        String other = createBoutique(token, Map.of("name", "Atelier Cari", "settlementType", "FIXED_COST"));
        createItem(token, linen, "100000", "50000", "Blouse Renda Cari");
        createItem(token, linen, "100000", "50000", "Rok Plisket Cari");
        createItem(token, other, "100000", "50000", "Dress Satin Cari");
        createItem(token, other, "100000", "50000", "Diskon 50% Cari");

        JsonNode byName = json(get("/api/items").param("q", "renda cari").header("Authorization", "Bearer " + token));
        assertThat(byName.get("totalItems").asLong()).isEqualTo(1);
        assertThat(byName.get("items").get(0).get("name").asText()).isEqualTo("Blouse Renda Cari");

        JsonNode byBoutique = json(get("/api/items").param("q", "LINEN CARI").header("Authorization", "Bearer " + token));
        assertThat(byBoutique.get("totalItems").asLong()).isEqualTo(2);

        JsonNode literalPercent = json(get("/api/items").param("q", "50%").header("Authorization", "Bearer " + token));
        assertThat(literalPercent.get("totalItems").asLong()).isEqualTo(1);

        JsonNode first = json(get("/api/items").param("q", "cari").param("size", "3")
                .header("Authorization", "Bearer " + token));
        assertThat(first.get("items")).hasSize(3);
        assertThat(first.get("totalItems").asLong()).isEqualTo(4);
        assertThat(first.get("totalPages").asInt()).isEqualTo(2);
        assertThat(first.get("hasNext").asBoolean()).isTrue();
        JsonNode second = json(get("/api/items").param("q", "cari").param("size", "3").param("page", "1")
                .header("Authorization", "Bearer " + token));
        assertThat(second.get("items")).hasSize(1);
        assertThat(second.get("hasNext").asBoolean()).isFalse();

        JsonNode capped = json(get("/api/items").param("size", "100000").header("Authorization", "Bearer " + token));
        assertThat(capped.get("size").asInt()).isEqualTo(100);

        JsonNode boutiques = json(get("/api/boutiques").param("q", "cari").header("Authorization", "Bearer " + token));
        assertThat(boutiques.get("totalItems").asLong()).isEqualTo(2);
        assertThat(boutiques.get("items").get(0).get("name").asText()).isEqualTo("Atelier Cari");

        JsonNode staff = json(get("/api/users").param("role", "STAFF").header("Authorization", "Bearer " + token));
        assertThat(staff.get("items")).allSatisfy(user -> assertThat(user.get("role").asText()).isEqualTo("STAFF"));
    }

    @Test
    void repeatedLoginFailuresStayGenericThenSlowDown() throws Exception {
        MvcResult unknown = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"tidak-ada\",\"password\":\"salahsalah\"}"))
                .andExpect(status().isUnauthorized())
                .andReturn();
        assertThat(unknown.getResponse().getContentAsString()).contains("Nama pengguna atau kata sandi salah.");

        for (int attempt = 0; attempt < 7; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"tidak-ada\",\"password\":\"salahsalah\"}"))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"tidak-ada\",\"password\":\"salahsalah\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void itemCanBeCreatedWithoutPhoto() throws Exception {
        String token = token(loginResult("owner", "owner123"));
        String boutiqueId = createBoutique(token, Map.of(
                "name", "Tanpa Foto",
                "settlementType", "REVENUE_SPLIT",
                "sharePercent", 50));
        MvcResult result = mockMvc.perform(multipart("/api/items")
                        .param("boutiqueId", boutiqueId)
                        .param("listPrice", "25000")
                        .param("name", "Tanpa foto")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(body.get("photoId").isNull()).isTrue();
        assertThat(body.get("name").asText()).isEqualTo("Tanpa foto");
    }

    @Test
    void ambiguousAmountsAndFutureDatesAreRejected() throws Exception {
        String token = token(loginResult("owner", "owner123"));
        String boutiqueId = createBoutique(token, Map.of("name", "Butik Validasi", "settlementType", "FIXED_COST"));
        // "150.000" is how 150 thousand is written in Indonesia; it must not be stored as Rp150.
        mockMvc.perform(multipart("/api/items")
                        .param("boutiqueId", boutiqueId)
                        .param("listPrice", "150.000")
                        .param("costPrice", "90000")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
        String itemId = createItem(token, boutiqueId, "150000", "90000", "Validasi");
        mockMvc.perform(post("/api/items/" + itemId + "/sell")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"soldPrice\": 150.000}"))
                .andExpect(status().isBadRequest());
        String tomorrow = LocalDate.now(ZONE).plusDays(1).toString();
        mockMvc.perform(post("/api/finance/payments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "boutiqueId", boutiqueId, "amount", 1000, "paidOn", tomorrow))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(multipart("/api/finance/expenses")
                        .param("amount", "1000")
                        .param("spentOn", tomorrow)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void simultaneousPaymentsNeverAllocateTheSameDebtTwice() throws Exception {
        String token = token(loginResult("owner", "owner123"));
        String boutiqueId = createBoutique(token, Map.of("name", "Butik Bersamaan", "settlementType", "FIXED_COST"));
        String itemId = createItem(token, boutiqueId, "150000", "100000", "Bersamaan");
        mockMvc.perform(post("/api/items/" + itemId + "/sell")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"soldPrice\": 150000}"))
                .andExpect(status().isOk());
        String body = objectMapper.writeValueAsString(Map.of("boutiqueId", boutiqueId, "amount", 100000));
        var start = new java.util.concurrent.CountDownLatch(1);
        var pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var calls = new java.util.ArrayList<java.util.concurrent.Future<Integer>>();
            for (int i = 0; i < 2; i++) {
                calls.add(pool.submit(() -> {
                    start.await();
                    return mockMvc.perform(post("/api/finance/payments")
                                    .header("Authorization", "Bearer " + token)
                                    .contentType(MediaType.APPLICATION_JSON)
                                    .content(body))
                            .andReturn().getResponse().getStatus();
                }));
            }
            start.countDown();
            for (var call : calls) {
                assertThat(call.get()).isEqualTo(200);
            }
        } finally {
            pool.shutdown();
        }
        JsonNode debt = findBy(json(get("/api/finance/debts").header("Authorization", "Bearer " + token)),
                "boutiqueId", boutiqueId);
        assertMoney(debt, "debt", "0.00");
        assertMoney(debt, "credit", "100000.00");
    }

    @Test
    void ownerResetsStaffPasswordAndCannotStrandItemsBySwitchingToFixedCost() throws Exception {
        String token = token(loginResult("owner", "owner123"));
        JsonNode staffUser = json(post("/api/users")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "name", "Staf Reset", "username", "staf.reset", "password", "awal-12345"))));
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/users/" + staffUser.get("id").asText() + "/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"baru-12345\"}"))
                .andExpect(status().isOk());
        loginResult("staf.reset", "baru-12345");

        String splitId = createBoutique(token, Map.of(
                "name", "Butik Ganti Cara", "settlementType", "REVENUE_SPLIT", "sharePercent", 60));
        String itemId = createItem(token, splitId, "100000", null, "Tanpa modal");
        var toFixed = objectMapper.writeValueAsString(Map.of(
                "name", "Butik Ganti Cara", "settlementType", "FIXED_COST", "active", true));
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/boutiques/" + splitId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toFixed))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/items/" + itemId + "/return").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/boutiques/" + splitId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(toFixed))
                .andExpect(status().isOk());
    }

    @Test
    void publicCatalogShowsOnlyShelfItemsWithoutPrivateDetails() throws Exception {
        String token = token(loginResult("owner", "owner123"));
        String shown = createBoutique(token, Map.of(
                "name", "Butik Etalase", "settlementType", "REVENUE_SPLIT", "sharePercent", 60));
        String hidden = createBoutique(token, Map.of(
                "name", "Butik Tutup", "settlementType", "REVENUE_SPLIT", "sharePercent", 60));

        String onShelf = createItem(token, shown, "180000", null, "Katalog Dress");
        String sold = createItem(token, shown, "90000", null, "Katalog Laku");
        createItem(token, hidden, "75000", null, "Katalog Butik Tutup");
        mockMvc.perform(multipart("/api/items")
                        .param("boutiqueId", shown)
                        .param("listPrice", "50000")
                        .param("name", "Katalog Tanpa Foto")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        JsonNode soldItem = json(get("/api/items").param("q", "Katalog Laku").header("Authorization", "Bearer " + token))
                .get("items").get(0);
        String soldPhoto = soldItem.get("photoId").asText();
        mockMvc.perform(get("/api/public/photos/" + soldPhoto)).andExpect(status().isOk());
        mockMvc.perform(post("/api/items/" + sold + "/sell")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("soldPrice", 90000))))
                .andExpect(status().isOk());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/boutiques/" + hidden)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Butik Tutup", "settlementType", "REVENUE_SPLIT",
                                "sharePercent", 60, "active", false))))
                .andExpect(status().isOk());

        // No login needed, and only the one item that is on the rack, has a photo and an open boutique.
        JsonNode page = json(get("/api/public/items").param("q", "katalog"));
        assertThat(page.get("totalItems").asLong()).isEqualTo(1);
        JsonNode item = page.get("items").get(0);
        assertThat(item.get("id").asText()).isEqualTo(onShelf);
        assertThat(item.get("name").asText()).isEqualTo("Katalog Dress");
        assertMoney(item, "price", "180000");
        assertThat(item.properties().stream().map(Map.Entry::getKey).toList())
                .containsExactlyInAnyOrder("id", "name", "price", "photoId");
        assertThat(page.toString()).doesNotContain("Butik Etalase").doesNotContain(shown);

        mockMvc.perform(get("/api/public/photos/" + item.get("photoId").asText())).andExpect(status().isOk());
        mockMvc.perform(get("/api/public/photos/" + soldPhoto)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/public/items").param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(result -> assertThat(objectMapper.readTree(result.getResponse().getContentAsString())
                        .get("size").asInt()).isLessThanOrEqualTo(48));

        // The shop's own API and photos stay private.
        mockMvc.perform(get("/api/items")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/photos/" + item.get("photoId").asText())).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/public/items")).andExpect(status().isUnauthorized());
        assertThat(json(get("/api/public/shop")).get("name").asText()).isNotBlank();
    }

    private MvcResult loginResult(String username, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
    }

    private String token(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private String refreshValue(MvcResult result) {
        String header = result.getResponse().getHeader("Set-Cookie");
        assertThat(header).startsWith("refresh_token=");
        return header.substring("refresh_token=".length(), header.indexOf(';'));
    }

    private String createBoutique(String token, Map<String, Object> body) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/boutiques")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText();
    }

    private String createItem(String token, String boutiqueId, String listPrice, String costPrice, String name)
            throws Exception {
        var request = multipart("/api/items")
                .file(new MockMultipartFile("photo", "a.png", "image/png", PNG))
                .param("boutiqueId", boutiqueId)
                .param("listPrice", listPrice)
                .param("name", name)
                .header("Authorization", "Bearer " + token);
        if (costPrice != null) {
            request.param("costPrice", costPrice);
        }
        MvcResult result = mockMvc.perform(request).andExpect(status().isOk()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText();
    }

    private JsonNode summary(String token, LocalDate today) throws Exception {
        return json(get("/api/finance/summary")
                .param("from", today.toString())
                .param("to", today.toString())
                .header("Authorization", "Bearer " + token));
    }

    private JsonNode json(org.springframework.test.web.servlet.RequestBuilder request) throws Exception {
        MvcResult result = mockMvc.perform(request).andExpect(status().isOk()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode findBy(JsonNode rows, String field, String value) {
        for (JsonNode row : rows) {
            if (value.equals(row.get(field).asText())) {
                return row;
            }
        }
        throw new AssertionError("Missing " + value);
    }

    private void assertMoney(JsonNode node, String field, String expected) {
        assertThat(node.get(field).decimalValue()).isEqualByComparingTo(new BigDecimal(expected));
    }
}
