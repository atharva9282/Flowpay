package com.cfs.flowpay.merchant;

import com.cfs.flowpay.common.ApiException;
import com.cfs.flowpay.common.Ids;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Set;

@Service
public class MerchantService {

    private final MerchantRepository repository;
    private final Set<String> allowedHosts;

    public MerchantService(MerchantRepository repository, @Value("${app.webhook-hosts}") String hosts) {
        this.repository = repository;
        this.allowedHosts = Set.of(hosts.split(","));
    }


    public static String hash(String value)
    {
        try {
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-256")
                            .digest(value.getBytes(StandardCharsets.UTF_8)));
        }
        catch (NoSuchAlgorithmException e)
        {
            throw new IllegalStateException(e);
        }
    }

    public MerchantDTOs.Registered registered(MerchantDTOs.Register r)
    {
        Merchant m = new Merchant();
        m.id = Ids.next("mer");
        m.name = r.name();
        m.email = r.email();
        String key = Ids.next("fp_test");
        m.apiKeyHash = hash(key);
        m.webhookSecret = Ids.next("whsec");
        repository.save(m);
        return new MerchantDTOs.Registered(m, m.apiKeyHash, m.webhookSecret);
    }

    public Merchant authenticate(String key)
    {
        if(key == null || key.isBlank()){
            throw new ApiException(HttpStatus.UNAUTHORIZED, "A valid API key required");
        }

        return repository.findByApiKeyHash(hash(key))
                .orElseThrow(()-> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid API key"));
    }

    public Merchant lock(String id)
    {
        return repository.lockById(id).orElseThrow(ApiException::missing);
    }

    @Transactional
    public Merchant update(String id, MerchantDTOs.Update r)
    {
        Merchant m = lock(id);
        validate(r.webhookUrl() );
        m.name = r.name();
        m.email = r.email();
        m.webhookUrl = r.webhookUrl();

        return m;
    }

    public void validate(String value)
    {
        if(value == null || value.isBlank()) return;

        try{
            URI u = URI.create(value);
            if (
                    !Set.of("http", "https").contains(u.getScheme())
                            || !allowedHosts.contains(u.getHost())
                            || u.getUserInfo() != null
                            || u.getFragment() != null
            ) {
                throw new IllegalStateException();
            }
        } catch (Exception e) {
            throw ApiException.bad("Webhook URL must be HTTP(s) and host is Webhook_host");
        }

    }


}
